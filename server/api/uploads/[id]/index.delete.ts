import { getRouterParam } from 'h3'
import { ownedUploadSession, discardUpload } from '~~/server/utils/resumableUpload'
import { assertShareOrigin } from '~~/server/utils/shares'
export default defineEventHandler(async event => {
    assertShareOrigin(event)
    const session = await ownedUploadSession(event, getRouterParam(event, 'id') ?? '', true)
    return discardUpload(session.id)
})
