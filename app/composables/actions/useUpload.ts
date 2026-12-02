import { uploadResumably } from '~/utils/resumableUpload'
import type { UploadKind } from '~~/shared/utils/resumableUpload'

interface UploadProgressState {
    loaded: number
    total: number | null
    transferred: boolean
}

export const useUpload = (url: string, label: string) => {
    const currentUser = useAuthUser()
    const uploads = reactive(new Map<symbol, UploadProgressState>())

    const isUploading = computed(() => {
        return uploads.size > 0
    })

    const isProcessing = computed(() => {
        return (
            uploads.size > 0 &&
            [...uploads.values()].every(upload => {
                return upload.transferred
            })
        )
    })

    const uploadProgress = computed(() => {
        if (isProcessing.value) {
            return 100
        }

        let loaded = 0
        let total = 0

        for (const upload of uploads.values()) {
            if (upload.total === null) {
                return null
            }

            loaded += upload.loaded
            total += upload.total
        }

        if (total <= 0) {
            return null
        }

        const percentage = Math.floor((loaded / total) * 100)

        return Math.min(99, Math.max(0, percentage))
    })

    const upload = async (
        files: FileList | File[],
        onSuccess?: () => Promise<void>,
        options?: {
            folderId?: string
        }
    ) => {
        if (!files.length) {
            return
        }

        const id = Symbol()
        uploads.set(id, {
            loaded: 0,
            total: null,
            transferred: false
        })

        try {
            const endpoint = new URL(url, window.location.origin)
            const total = Array.from(files).reduce((sum, file) => {
                return sum + file.size
            }, 0)
            uploads.set(id, {
                loaded: 0,
                total,
                transferred: false
            })
            if (!currentUser.value) {
                throw new Error(localize('You need to be logged in.'))
            }
            let kind: UploadKind = 'files'

            if (endpoint.pathname === '/api/notes/upload') {
                kind = 'notes'
            } else if (endpoint.pathname === '/api/folders') {
                kind = 'folders'
            }

            await uploadResumably(Array.from(files), {
                kind,
                folderId: options?.folderId ?? endpoint.searchParams.get('folderId'),
                scope: currentUser.value.id,
                label,
                onProgress: (loaded, total, transferred) => {
                    return uploads.set(id, {
                        loaded,
                        total,
                        transferred
                    })
                }
            })
            await onSuccess?.()
        } finally {
            uploads.delete(id)
        }
    }

    return {
        isUploading,
        isProcessing,
        uploadProgress,
        upload
    }
}
