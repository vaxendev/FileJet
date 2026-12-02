import { getRequestURL } from 'h3'
import { getAuthSession } from '~~/server/utils/auth'
import { protectHiddenRows } from '~~/server/utils/hiddenAccess'
import { ownedLibraryVisibility } from '~~/server/utils/hiddenItems'
import { isUuid } from '~~/server/utils/validation'

export default defineEventHandler(async event => {
    let path: string
    try {
        path = decodeURIComponent(getRequestURL(event).pathname)
    } catch {
        return
    }
    const match = /^\/api\/(files|folders|notes)\/([^/]+)(?:\/|$)/i.exec(path)
    if (!match) {
        return
    }
    const [, collectionName = '', id = ''] = match
    if (!isUuid(id)) {
        return
    }
    const session = getAuthSession(event)
    if (!session) {
        return
    }
    const collection = collectionName.toLowerCase()
    let type: 'file' | 'folder' | 'note'
    if (collection === 'files') {
        type = 'file'
    } else if (collection === 'folders') {
        type = 'folder'
    } else {
        type = 'note'
    }
    const item = await ownedLibraryVisibility(session.userId, id, type)
    if (item) {
        await protectHiddenRows(event, session.userId, [item])
    }
})
