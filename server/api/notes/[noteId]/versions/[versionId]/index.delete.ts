import { prisma } from '~~/server/utils/prisma'
import { inboxOwner, inboxParam } from '~~/server/utils/inbox'
import { assertShareOrigin } from '~~/server/utils/shares'
import { lockVersionedNote } from '~~/server/utils/noteVersions'
import { reserveStorage } from '~~/server/utils/storage'
import { throwError } from '~~/server/utils/error'
export default defineEventHandler(async event => {
    assertShareOrigin(event)
    const userId = inboxOwner(event)
    const noteId = inboxParam(event, 'noteId')
    const id = inboxParam(event, 'versionId')

    enforceRateLimit(event, `note-version-delete:${userId}`, 60, 60000)
    await prisma.$transaction(async tx => {
        await lockVersionedNote(tx, userId, noteId)
        const version = await tx.note_versions.findFirst({
            where: {
                id,
                user_id: userId,
                note_id: noteId
            }
        })
        if (!version) {
            throwError(404, 'Note version not found.')
        }
        await reserveStorage(tx, userId, -version.size)
        await tx.note_versions.delete({
            where: {
                id
            }
        })
    })
    return {
        success: true
    }
})
