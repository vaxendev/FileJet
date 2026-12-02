import { prisma } from '~~/server/utils/prisma'
import { inboxOwner, inboxParam } from '~~/server/utils/inbox'
import { assertShareOrigin } from '~~/server/utils/shares'
import { readShareBody } from '~~/server/utils/shareBody'
import { parseInboxReviewIds } from '~~/server/utils/inboxValidation'
import { rejectInboxUploads, removeInboxStoredFiles } from '~~/server/utils/inboxReview'

export default defineEventHandler(async event => {
    assertShareOrigin(event)
    const userId = inboxOwner(event)
    const id = inboxParam(event, 'id')

    enforceRateLimit(event, `inbox-bulk-review:${userId}`, 20, 60000)
    const body = await readShareBody(event, 65536)
    const uploadIds = parseInboxReviewIds(body.uploadIds)
    const result = await prisma.$transaction(
        tx => {
            return rejectInboxUploads(tx, userId, id, uploadIds)
        },
        {
            maxWait: 5000,
            timeout: 60000
        }
    )
    await removeInboxStoredFiles(result.keys)
    return {
        rejectedCount: result.rejectedCount
    }
})
