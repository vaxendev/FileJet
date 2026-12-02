export default defineNuxtPlugin(() => {
    const currentUser = useAuthUser()
    const { loadPreferences } = usePreferences()

    onNuxtReady(() => {
        watch(
            () => {
                return currentUser.value?.id
            },
            loadPreferences,
            {
                immediate: true
            }
        )
    })
})
