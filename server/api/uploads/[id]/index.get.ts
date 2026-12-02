import { getRouterParam } from 'h3'
import { ownedUploadSession, sessionView } from '~~/server/utils/resumableUpload'
export default defineEventHandler(async event => {
    return sessionView(await ownedUploadSession(event, getRouterParam(event, 'id') ?? ''))
})
