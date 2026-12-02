import { prisma } from '~~/server/utils/prisma'
import { inboxOwner, inboxParam } from '~~/server/utils/inbox'
import { assertShareOrigin } from '~~/server/utils/shares'
import { readShareBody } from '~~/server/utils/shareBody'
import { approveInboxUpload } from '~~/server/utils/inboxReview'
import { isUuid } from '~~/server/utils/validation'
import { throwError } from '~~/server/utils/error'
import { scanInboxFiles } from '~~/server/utils/fileSecurity'

export default defineEventHandler(async event => {
    assertShareOrigin(event)
    const userId = inboxOwner(event)
    const id = inboxParam(event, 'id')
    const uploadId = inboxParam(event, 'uploadId')

    enforceRateLimit(event, `inbox-review:${userId}`, 60, 60000)
    const body = await readShareBody(event)
    // The destination is explicit: null means Files, a UUID means a chosen folder.
    if (
        !('folderId' in body) ||
        (body.folderId !== null && (typeof body.folderId !== 'string' || !isUuid(body.folderId)))
    ) {
        throwError(400, 'Choose Files or a destination folder.')
    }
    const folderId = body.folderId
    await scanInboxFiles(userId, id, [uploadId])
    return await prisma.$transaction(
        tx => {
            return approveInboxUpload(tx, userId, id, uploadId, folderId)
        },
        {
            timeout: 30000
        }
    )
})
