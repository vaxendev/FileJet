import type { InboxFolder } from '~~/shared/types/inbox'

export const useInboxFolders = () => {
    const folders = ref<InboxFolder[]>([])
    const loadingFolders = ref(false)
    const folderError = ref('')

    const folderOptions = computed(() => {
        return folders.value.map(folder => {
            return {
                id: folder.id,
                label: folder.name
            }
        })
    })
    const loadFolders = async () => {
        loadingFolders.value = true
        folderError.value = ''
        try {
            folders.value = (await $fetch('/api/folders')).folders
        } catch {
            folderError.value = localize('Could not load folders.')
        } finally {
            loadingFolders.value = false
        }
    }
    return {
        folders,
        folderOptions,
        loadingFolders,
        folderError,
        loadFolders
    }
}
