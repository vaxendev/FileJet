import { getRouterParam } from 'h3'
import { ownedUploadSession, finishUpload } from '~~/server/utils/resumableUpload'
import { assertShareOrigin } from '~~/server/utils/shares'
import { enforceRateLimit } from '~~/server/utils/rateLimit'
export default defineEventHandler(async event => {
    assertShareOrigin(event)
    const session = await ownedUploadSession(event, getRouterParam(event, 'id') ?? '')
    enforceRateLimit(event, `upload-complete:${session.user_id}`, 60, 60000)
    return finishUpload(event, session.id, session.user_id)
})
