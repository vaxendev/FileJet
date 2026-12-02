import { prisma } from '~~/server/utils/prisma'
import { inboxOwner, inboxParam } from '~~/server/utils/inbox'
import { assertShareOrigin } from '~~/server/utils/shares'
import { rejectInboxUpload, removeInboxStoredFiles } from '~~/server/utils/inboxReview'

export default defineEventHandler(async event => {
    assertShareOrigin(event)
    const userId = inboxOwner(event)
    const id = inboxParam(event, 'id')
    const uploadId = inboxParam(event, 'uploadId')

    enforceRateLimit(event, `inbox-review:${userId}`, 60, 60000)
    const key = await prisma.$transaction(
        tx => {
            return rejectInboxUpload(tx, userId, id, uploadId)
        },
        {
            timeout: 30000
        }
    )
    await removeInboxStoredFiles([key])
    return {
        success: true
    }
})
