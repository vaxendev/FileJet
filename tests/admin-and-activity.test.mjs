import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadSource } from './helpers/source-module.mjs'

const owner = '10000000-0000-4000-8000-000000000001'
const targetId = '20000000-0000-4000-8000-000000000002'
const date = new Date('2026-11-01T10:00:00.000Z')

test('administration requires a current account with the ADMIN role', async () => {
    for (const [session, user, statusCode] of [
        [null, null, 401],
        [
            {
                userId: owner
            },
            null,
            401
        ],
        [
            {
                userId: owner
            },
            {
                id: owner,
                role: 'USER'
            },
            403
        ],
        [
            {
                userId: owner
            },
            {
                id: owner,
                role: 'ADMIN',
                username: 'admin'
            },
            null
        ]
    ]) {
        const queries = []
        const { requireAdmin } = loadSource('server/utils/admin.ts', {
            stubs: {
                'server/utils/prisma.ts': {
                    prisma: {
                        users: {
                            findUnique: async query => {
                                queries.push(query)
                                return user
                            }
                        }
                    }
                },
                'server/utils/auth.ts': {
                    getAuthSession: () => {
                        return session
                    }
                }
            }
        })

        if (statusCode) {
            await assert.rejects(requireAdmin({}), {
                statusCode
            })
        } else {
            assert.deepEqual(await requireAdmin({}), user)
        }
        assert.equal(queries.length, session ? 1 : 0)
        if (session) {
            assert.equal(queries[0].where.id, owner)
        }
    }
})

function historyFixture(rows = []) {
    const calls = []
    const findMany = model => {
        return async query => {
            calls.push({
                model,
                query
            })
            return rows
        }
    }
    const source = loadSource('server/utils/adminHistory.ts', {
        stubs: {
            'server/utils/prisma.ts': {
                prisma: {
                    activity_entries: {
                        findMany: findMany('user')
                    },
                    admin_events: {
                        findMany: findMany('admin')
                    }
                }
            }
        }
    })

    return {
        ...source,
        calls
    }
}

test('administration history retains account, search, action, type and date filters', async () => {
    const fixture = historyFixture()
    const result = await fixture.adminHistory({
        userId: owner,
        user: '  alice  ',
        q: '  plan  ',
        action: 'uploaded',
        type: 'file',
        from: '2026-10-01',
        to: '2026-11-01',
        limit: 20
    })
    const { query } = fixture.calls[0]

    assert.equal(result.source, 'user')
    assert.equal(query.where.user_id, owner)
    assert.equal(query.where.users.username.contains, 'alice')
    assert.equal(query.where.OR[0].name.contains, 'plan')
    assert.equal(query.where.action, 'uploaded')
    assert.equal(query.where.item_type, 'file')
    assert.equal(query.where.created_at.gte.toISOString(), '2026-10-01T00:00:00.000Z')
    assert.equal(query.take, 21)
    assert.deepEqual(query.orderBy, [
        {
            created_at: 'desc'
        },
        {
            id: 'desc'
        }
    ])
})

test('administration history paginates using the last returned row, including tied timestamps', async () => {
    const row = {
        id: owner,
        user_id: owner,
        item_id: targetId,
        item_type: 'file',
        action: 'uploaded',
        name: 'Plan.txt',
        previous_name: null,
        location: null,
        created_at: date,
        users: {
            username: 'alice'
        }
    }
    const fixture = historyFixture([
        row,
        {
            ...row,
            id: targetId
        }
    ])
    const result = await fixture.adminHistory({
        limit: 1
    })
    const cursor = JSON.parse(Buffer.from(result.nextCursor, 'base64url').toString())

    assert.equal(result.items.length, 1)
    assert.deepEqual(cursor, {
        id: owner,
        at: date.toISOString()
    })
    await fixture.adminHistory({
        limit: 1,
        cursor: result.nextCursor
    })
    assert.deepEqual(fixture.calls[1].query.where.AND, [
        {
            OR: [
                {
                    created_at: {
                        lt: date
                    }
                },
                {
                    created_at: date,
                    id: {
                        lt: owner
                    }
                }
            ]
        }
    ])
})

test('admin-event filters retain actor and target searches', async () => {
    const fixture = historyFixture()
    await fixture.adminHistory({
        source: 'admin',
        actorId: owner,
        userId: targetId,
        actor: 'admin',
        user: 'alice',
        action: 'account_updated',
        q: 'project'
    })
    const { model, query } = fixture.calls[0]

    assert.equal(model, 'admin')
    assert.equal(query.where.actor_id, owner)
    assert.equal(query.where.target_user_id, targetId)
    assert.equal(query.where.actor_username.contains, 'admin')
    assert.equal(query.where.target_username.contains, 'alice')
    assert.equal(query.where.OR[2].team_name.contains, 'project')
})

test('invalid history filters fail before querying data', async () => {
    for (const query of [
        {
            source: 'unknown'
        },
        {
            actor: 'admin'
        },
        {
            source: 'admin',
            type: 'file'
        },
        {
            action: 'unknown'
        },
        {
            userId: 'bad'
        },
        {
            from: 'bad'
        },
        {
            from: '2026-11-01',
            to: '2026-10-01'
        },
        {
            limit: 0
        },
        {
            cursor: 'bad'
        },
        {
            q: ['plan']
        }
    ]) {
        const fixture = historyFixture()
        await assert.rejects(fixture.adminHistory(query), {
            statusCode: 400
        })
        assert.equal(fixture.calls.length, 0)
    }
})

test('administrator role updates recheck authorization under the lock and protect the final admin', async () => {
    const calls = []
    const actor = {
        id: owner,
        username: 'admin'
    }
    const transaction = {
        $queryRaw: async strings => {
            calls.push(strings.join('?'))
            return []
        },
        users: {
            findUnique: async () => {
                calls.push('read target')
                return {
                    id: targetId,
                    role: 'ADMIN',
                    storage_used: 0n
                }
            },
            count: async () => {
                calls.push('count admins')
                return 1
            },
            update: async () => {
                throw new Error('The last admin must not be updated.')
            }
        }
    }
    const handler = loadSource('server/api/admin/users/[id].patch.ts', {
        globals: {
            defineEventHandler: value => {
                return value
            },
            getRouterParam: () => {
                return targetId
            },
            setHeader() {
                return undefined
            }
        },
        stubs: {
            'server/utils/prisma.ts': {
                prisma: {
                    $transaction: async callback => {
                        return callback(transaction)
                    }
                }
            },
            'server/utils/admin.ts': {
                requireAdmin: async () => {
                    calls.push('authorize')
                    return actor
                }
            },
            'server/utils/rateLimit.ts': {
                enforceRateLimit() {
                    return undefined
                }
            },
            'server/utils/shares.ts': {
                assertShareOrigin() {
                    return undefined
                }
            },
            'server/utils/shareBody.ts': {
                readShareBody: async () => {
                    return {
                        role: 'USER',
                        storageLimit: '1024'
                    }
                }
            },
            'server/utils/adminEvents.ts': {}
        }
    }).default

    await assert.rejects(handler({}), {
        statusCode: 409
    })
    assert.equal(calls[0], 'authorize')
    assert.match(calls[1], /pg_advisory_xact_lock/)
    assert.equal(calls[2], 'authorize')
    assert.match(calls[3], /FOR UPDATE/)
    assert.deepEqual(calls.slice(4), ['read target', 'count admins'])
})

test('activity hooks persist only successful responses and always clear the capture', async () => {
    for (const [status, body, expected] of [
        [
            200,
            {
                success: true
            },
            1
        ],
        [
            201,
            {
                success: true
            },
            1
        ],
        [
            400,
            {
                message: 'bad'
            },
            0
        ],
        [500, {}, 0],
        [200, new Error('failed'), 0]
    ]) {
        const hooks = new Map()
        const writes = []
        const capture = {
            owner,
            targets: []
        }
        const plugin = loadSource('server/plugins/activity.ts', {
            globals: {
                defineNitroPlugin: callback => {
                    return callback
                }
            },
            stubs: {
                h3: {
                    getResponseStatus: () => {
                        return status
                    }
                },
                'server/utils/activity.ts': {
                    captureActivity: async () => {
                        return capture
                    },
                    finishActivity: async (...args) => {
                        writes.push(args)
                    }
                }
            }
        }).default
        plugin({
            hooks: {
                hook: (name, callback) => {
                    hooks.set(name, callback)
                }
            }
        })
        const event = {
            context: {
                activityShareTarget: {
                    itemType: 'file',
                    itemId: targetId
                }
            }
        }

        await hooks.get('request')(event)
        await hooks.get('beforeResponse')(event, {
            body
        })
        assert.equal(event.context.activityCapture, null)
        assert.equal(writes.length, expected)
        if (expected) {
            assert.deepEqual(writes[0], [capture, body, event.context.activityShareTarget])
        }
    }
})

test('quota calculations retain exact integer bytes and storage updates lock before writing', async () => {
    const { adminQuotaBytes } = loadSource('app/utils/adminQuota.ts', {
        stubs: {
            'app/utils/messages.ts': {
                localize: value => {
                    return value
                }
            }
        }
    })
    assert.equal(adminQuotaBytes('1.5'), '1572864')
    assert.equal(adminQuotaBytes('0.000001'), '1')
    assert.equal(adminQuotaBytes(0), '0')
    for (const value of ['-1', '1e3', '1.0000001', 'Infinity']) {
        assert.throws(() => {
            adminQuotaBytes(value)
        })
    }

    const { reserveStorage } = loadSource('server/utils/storage.ts')
    const calls = []
    const transaction = {
        $queryRaw: async strings => {
            assert.match(strings.join('?'), /FOR UPDATE/)
            calls.push('lock')
            return [
                {
                    storage_used: 10n,
                    storage_limit: 20n
                }
            ]
        },
        users: {
            update: async query => {
                calls.push(query.data.storage_used)
            }
        }
    }
    assert.equal(await reserveStorage(transaction, owner, 5n), 15n)
    assert.deepEqual(calls, ['lock', 15n])
    await assert.rejects(reserveStorage(transaction, owner, 11n), {
        statusCode: 400
    })
    await assert.rejects(reserveStorage(transaction, owner, -11n), {
        statusCode: 409
    })
    assert.deepEqual(calls, ['lock', 15n, 'lock', 'lock'])
})
