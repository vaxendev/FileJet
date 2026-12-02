import { cleanupShareActivityKeys } from '~~/server/utils/shareStatistics'
import { cleanupExpiredUploads } from '~~/server/utils/resumableUpload'
export default defineNitroPlugin(nitro => {
    let running = false
    const clean = async () => {
        if (running) {
            return
        }
        running = true
        try {
            await cleanupExpiredUploads()
            await cleanupShareActivityKeys()
        } catch (error) {
            console.error('[EXPIRED UPLOAD CLEANUP]', error)
        } finally {
            running = false
        }
    }
    const timer = setInterval(clean, 15 * 60 * 1000)
    timer.unref()
    void clean()
    nitro.hooks.hook('close', () => {
        return clearInterval(timer)
    })
})
