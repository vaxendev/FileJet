import { throwError } from '~~/server/utils/error'
import { prisma } from '~~/server/utils/prisma'
import { getAuthSession } from '~~/server/utils/auth'
import { isUuid } from '~~/server/utils/validation'
import { shareState } from '~~/server/utils/shares'
import { hasHiddenAncestor } from '~~/server/utils/hiddenItems'

export default defineEventHandler(async event => {
    const session = getAuthSession(event)

    if (!session) {
        throwError(401, 'You need to be logged in.')
    }

    const id = getRouterParam(event, 'noteId')

    if (!id || !isUuid(id)) {
        throwError(400, 'Invalid note ID.')
    }

    const note = await prisma.notes.findFirst({
        where: {
            id,
            user_id: session.userId
        }
    })

    if (!note) {
        throwError(404, 'Note not found.')
    }

    const [folder, share, effectivelyHidden] = await Promise.all([
        note.folder_id
            ? prisma.folders.findFirst({
                  where: {
                      id: note.folder_id,
                      user_id: session.userId
                  },
                  select: {
                      id: true,
                      name: true
                  }
              })
            : null,
        prisma.shared_items.findFirst({
            where: {
                user_id: session.userId,
                item_id: id,
                item_type: 'note'
            }
        }),
        note.hidden || hasHiddenAncestor(session.userId, note.folder_id)
    ])

    setHeader(event, 'Cache-Control', 'no-store')

    return {
        ...note,
        effectivelyHidden,
        size: note.size.toString(),
        folder,
        share: shareState(event, share)
    }
})
