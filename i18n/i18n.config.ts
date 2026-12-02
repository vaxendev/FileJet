export default defineI18nConfig(() => {
    return {
        legacy: false,
        fallbackLocale: 'en',
        missingWarn: import.meta.dev,
        fallbackWarn: import.meta.dev
    }
})
