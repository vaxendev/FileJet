import type { Prisma } from '~~/src/generated/prisma/client'
import { prisma } from './prisma'
import { throwError } from './error'
import { isUuid } from './validation'
import { adminEventView } from './adminEvents'
import {
    adminActionLabels,
    type AdminHistoryPage,
    type AdminUserActivity
} from '~~/shared/types/adminActivity'
import { activityActions, type ActivityAction, type ActivityKind } from '~~/shared/types/activity'

function readFilterText(query: Record<string, unknown>, name: string, max = 120) {
    const value = query[name]
    if (value === undefined || value === '') {
        return ''
    }
    if (typeof value !== 'string' || value.length > max) {
        throwError(400, `Invalid ${name} filter.`)
    }
    return value.trim()
}
export const adminUserActivitySelect = {
    id: true,
    user_id: true,
    item_id: true,
    item_type: true,
    action: true,
    name: true,
    previous_name: true,
    location: true,
    created_at: true,
    users: {
        select: {
            username: true
        }
    }
} as const
export const adminUserActivityView = (
    row: Prisma.activity_entriesGetPayload<{
        select: typeof adminUserActivitySelect
    }>
): AdminUserActivity => {
    return {
        id: row.id,
        userId: row.user_id,
        username: row.users.username,
        itemId: row.item_id,
        type: row.item_type as ActivityKind,
        action: row.action as ActivityAction,
        name: row.name,
        previousName: row.previous_name,
        location: row.location,
        createdAt: row.created_at.toISOString()
    }
}
export async function adminHistory(query: Record<string, unknown>): Promise<AdminHistoryPage> {
    const source = readFilterText(query, 'source', 10) || 'user'
    if (!['user', 'admin'].includes(source)) {
        throwError(400, 'Invalid history source.')
    }
    const searchText = readFilterText(query, 'q')
    const account = readFilterText(query, 'user', 100)
    const actor = readFilterText(query, 'actor', 100)
    const action = readFilterText(query, 'action', 32)
    const type = readFilterText(query, 'type', 16)

    const userId = readFilterText(query, 'userId', 36)
    const actorId = readFilterText(query, 'actorId', 36)

    if ((userId && !isUuid(userId)) || (actorId && !isUuid(actorId))) {
        throwError(400, 'Invalid account ID.')
    }
    const limit = query.limit === undefined ? 50 : Number(query.limit)
    if (!Number.isSafeInteger(limit) || limit < 1 || limit > 50) {
        throwError(400, 'Invalid page size.')
    }
    const dateRange: {
        gte?: Date
        lt?: Date
    } = {}
    for (const [name, key] of [
        ['from', 'gte'],
        ['to', 'lt']
    ] as const) {
        const value = readFilterText(query, name, 40)
        if (value) {
            const date = new Date(value)
            if (!Number.isFinite(date.getTime())) {
                throwError(400, 'Invalid date filter.')
            }
            dateRange[key] = date
        }
    }
    if (dateRange.gte && dateRange.lt && dateRange.gte >= dateRange.lt) {
        throwError(400, 'Invalid date range.')
    }
    let cursor:
        | {
              at: Date
              id: string
          }
        | undefined
    const encoded = readFilterText(query, 'cursor', 256)
    if (encoded) {
        try {
            const value = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
            const date = new Date(value.at)
            if (!isUuid(value.id) || !Number.isFinite(date.getTime())) {
                throw Error()
            }
            cursor = {
                at: date,
                id: value.id
            }
        } catch {
            throwError(400, 'Invalid history cursor.')
        }
    }
    const cursorConditions = cursor
        ? [
              {
                  OR: [
                      {
                          created_at: {
                              lt: cursor.at
                          }
                      },
                      {
                          created_at: cursor.at,
                          id: {
                              lt: cursor.id
                          }
                      }
                  ]
              }
          ]
        : undefined
    const getNextCursor = (
        rows: {
            id: string
            created_at: Date
        }[]
    ) => {
        return rows.length > limit
            ? Buffer.from(
                  JSON.stringify({
                      id: rows[limit - 1]!.id,
                      at: rows[limit - 1]!.created_at.toISOString()
                  })
              ).toString('base64url')
            : null
    }
    if (source === 'user') {
        if (actor || actorId) {
            throwError(400, 'Actor filter applies to admin actions.')
        }
        if (action && !Object.hasOwn(activityActions, action)) {
            throwError(400, 'Invalid action filter.')
        }
        if (type && !['file', 'folder', 'note', 'inbox', 'batch'].includes(type)) {
            throwError(400, 'Invalid type filter.')
        }
        const where: Prisma.activity_entriesWhereInput = {}
        if (userId) {
            where.user_id = userId
        }
        if (account) {
            where.users = {
                username: {
                    contains: account,
                    mode: 'insensitive'
                }
            }
        }
        if (action) {
            where.action = action
        }
        if (type) {
            where.item_type = type
        }
        if (Object.keys(dateRange).length) {
            where.created_at = dateRange
        }
        if (cursorConditions) {
            where.AND = cursorConditions
        }
        if (searchText) {
            where.OR = [
                {
                    name: {
                        contains: searchText,
                        mode: 'insensitive'
                    }
                },
                {
                    previous_name: {
                        contains: searchText,
                        mode: 'insensitive'
                    }
                }
            ]
        }
        const rows = await prisma.activity_entries.findMany({
            where,
            select: adminUserActivitySelect,
            orderBy: [
                {
                    created_at: 'desc'
                },
                {
                    id: 'desc'
                }
            ],
            take: limit + 1
        })
        return {
            source: 'user',
            items: rows.slice(0, limit).map(adminUserActivityView),
            nextCursor: getNextCursor(rows)
        }
    }
    if (type) {
        throwError(400, 'Item type applies to user activity.')
    }
    if (action && !Object.hasOwn(adminActionLabels, action)) {
        throwError(400, 'Invalid action filter.')
    }
    const where: Prisma.admin_eventsWhereInput = {}
    if (userId) {
        where.target_user_id = userId
    }
    if (actorId) {
        where.actor_id = actorId
    }
    if (account) {
        where.target_username = {
            contains: account,
            mode: 'insensitive'
        }
    }
    if (actor) {
        where.actor_username = {
            contains: actor,
            mode: 'insensitive'
        }
    }
    if (action) {
        where.action = action
    }
    if (Object.keys(dateRange).length) {
        where.created_at = dateRange
    }
    if (cursorConditions) {
        where.AND = cursorConditions
    }
    if (searchText) {
        where.OR = [
            {
                target_username: {
                    contains: searchText,
                    mode: 'insensitive'
                }
            },
            {
                actor_username: {
                    contains: searchText,
                    mode: 'insensitive'
                }
            },
            {
                team_name: {
                    contains: searchText,
                    mode: 'insensitive'
                }
            }
        ]
    }
    const rows = await prisma.admin_events.findMany({
        where,
        orderBy: [
            {
                created_at: 'desc'
            },
            {
                id: 'desc'
            }
        ],
        take: limit + 1
    })
    return {
        source: 'admin',
        items: rows.slice(0, limit).map(adminEventView),
        nextCursor: getNextCursor(rows)
    }
}
