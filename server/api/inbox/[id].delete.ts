import { prisma } from '~~/server/utils/prisma'
import { inboxOwner, inboxParam } from '~~/server/utils/inbox'
import { assertShareOrigin } from '~~/server/utils/shares'
import { lockOwnedInbox, removeInboxStoredFiles } from '~~/server/utils/inboxReview'
import { reserveStorage } from '~~/server/utils/storage'

export default defineEventHandler(async event => {
    assertShareOrigin(event)
    const userId = inboxOwner(event)
    const id = inboxParam(event, 'id')
    const keys = await prisma.$transaction(
        async tx => {
            await lockOwnedInbox(tx, userId, id)
            const pending = await tx.request_uploads.findMany({
                where: {
                    request_id: id,
                    status: 'pending'
                },
                select: {
                    storage_key: true,
                    size: true
                }
            })
            await reserveStorage(
                tx,
                userId,
                -pending.reduce((sum, upload) => {
                    return sum + upload.size
                }, 0n)
            )
            await tx.file_requests.delete({
                where: {
                    id
                }
            })
            return pending.flatMap(upload => {
                return upload.storage_key ? [upload.storage_key] : []
            })
        },
        {
            timeout: 30000
        }
    )
    await removeInboxStoredFiles(keys)
    return {
        success: true
    }
})
