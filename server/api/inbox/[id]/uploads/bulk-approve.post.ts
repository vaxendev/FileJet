import { prisma } from '~~/server/utils/prisma'
import { inboxOwner, inboxParam } from '~~/server/utils/inbox'
import { assertShareOrigin } from '~~/server/utils/shares'
import { readShareBody } from '~~/server/utils/shareBody'
import { parseInboxReviewIds } from '~~/server/utils/inboxValidation'
import { approveInboxUploads } from '~~/server/utils/inboxReview'
import { isUuid } from '~~/server/utils/validation'
import { throwError } from '~~/server/utils/error'
import { scanInboxFiles } from '~~/server/utils/fileSecurity'

export default defineEventHandler(async event => {
    assertShareOrigin(event)
    const userId = inboxOwner(event)
    const id = inboxParam(event, 'id')

    enforceRateLimit(event, `inbox-bulk-review:${userId}`, 20, 60000)
    const body = await readShareBody(event, 65536)
    const uploadIds = parseInboxReviewIds(body.uploadIds)
    if (
        !('folderId' in body) ||
        (body.folderId !== null && (typeof body.folderId !== 'string' || !isUuid(body.folderId)))
    ) {
        throwError(400, 'Choose Files or a destination folder.')
    }
    const folderId = body.folderId
    await scanInboxFiles(userId, id, uploadIds)
    return await prisma.$transaction(
        tx => {
            return approveInboxUploads(tx, userId, id, uploadIds, folderId)
        },
        {
            maxWait: 5000,
            timeout: 60000
        }
    )
})
