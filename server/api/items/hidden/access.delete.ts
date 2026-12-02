import { hiddenAccount, lockHidden } from '~~/server/utils/hiddenAccess'
import { assertShareOrigin } from '~~/server/utils/shares'

export default defineEventHandler(event => {
    assertShareOrigin(event)
    hiddenAccount(event)
    lockHidden(event)
    return {
        success: true
    }
})
