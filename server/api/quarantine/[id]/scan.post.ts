import { inboxOwner } from '~~/server/utils/inbox'
import { ownedQuarantineRecord } from '~~/server/utils/quarantine'
import { scanStoredFile } from '~~/server/utils/fileSecurity'
import { assertShareOrigin } from '~~/server/utils/shares'
export default defineEventHandler(async event => {
    assertShareOrigin(event)
    const userId = inboxOwner(event)
    enforceRateLimit(event, `file-scan:${userId}`, 20, 60000)
    const record = await ownedQuarantineRecord(userId, getRouterParam(event, 'id'))
    setHeader(event, 'Cache-Control', 'no-store')
    return scanStoredFile(userId, record.storage_key, true)
})
