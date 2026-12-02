<template>
    <DetailsWorkspace
        v-if="folder"
        v-model="activeTab"
        :title="folder.name"
        :summary="formatFileSize(folder.totalSize)"
        :item-id="folder.id"
        :tags="folder.tags"
        @tags-changed="folder.tags = $event"
        item-type="folder"
        :metadata="metadataRows"
        :share="folder.share"
        :is-favorite="isFavorite"
        :busy="busy"
        @back="goBack"
        @download="downloadFolder(id)"
        @favorite="toggleFavorite"
        @rename="startRename"
        @delete="removeFolder"
        @share-changed="folder.share = $event"
    >
        <div
            class="folder-workspace relative flex min-h-0 min-w-0 flex-1 flex-col"
            @dragenter="dragenter"
            @dragover="dragover"
            @dragleave="dragleave"
            @drop="drop"
        >
            <NuxtLink
                v-if="folder.parent"
                class="parent-link flex items-center gap-2 pt-5 pr-5 pb-0 pl-5 text-sm leading-[inherit]
                    text-accent no-underline"
                :to="`/folders/${folder.parent.id}`"
            >
                <Icon name="solar:arrow-left-linear" />
                {{ folder.parent.name }}
            </NuxtLink>
            <FolderBrowser
                :key="id"
                :current-folder-id="id"
                :items="folder.items"
                :favorite-ids="favoriteIds"
                :pending="pending"
                :busy="busy"
                :preview-url="previewUrl"
                @open="openItem"
                @action="itemAction"
                @delete-selected="deleteSelected"
                @moved="refreshContents"
            >
                <template #controls>
                    <button
                        type="button"
                        class="inbox-button inbox-primary"
                        :disabled="busy || pending"
                        @click="openFolderForm"
                    >
                        <Icon
                            name="solar:add-folder-bold"
                            size="18"
                        />
                        {{ $msg('New folder') }}
                    </button>
                    <UploadButton
                        :text="$msg('Upload Files')"
                        mode="file"
                        variant="secondary"
                        :disabled="busy || pending"
                        @files="uploadFilesHere"
                    />
                    <UploadButton
                        :text="$msg('Upload Folder')"
                        mode="folder"
                        variant="secondary"
                        :disabled="busy || pending"
                        @folder="uploadFolderHere"
                    />
                </template>
            </FolderBrowser>
            <div
                v-if="isDragging && !busy && !pending"
                class="folder-drop-overlay pointer-events-none absolute inset-2 z-20 flex items-center
                    justify-center rounded-[18px] border-2 border-dashed border-accent bg-canvas p-4
                    text-foreground"
            >
                <div
                    class="folder-drop-message flex max-w-full flex-col items-center gap-[0.65rem]
                        text-center"
                >
                    <Icon
                        class="max-w-full text-[0.8125rem] wrap-anywhere text-heading-muted
                            first:text-[2.5rem] first:text-accent"
                        name="solar:cloud-upload-bold"
                    />
                    <strong class="text-[0.9375rem] first:text-[2.5rem] first:text-accent">
                        {{ $msg('Drop files or folders to upload') }}
                    </strong>
                    <span
                        class="max-w-full text-[0.8125rem] wrap-anywhere text-heading-muted
                            first:text-[2.5rem] first:text-accent"
                    >
                        {{ $msg('Upload to') }} {{ folder.name }}
                    </span>
                </div>
            </div>
            <UploadProgress
                :active="isUploading || folderActions.isUploading.value"
                :progress="isUploading ? uploadProgress : folderActions.uploadProgress.value"
                :processing="isProcessing || folderActions.uploadProgress.value === 100"
                :label="$msg('Uploading files and folders...')"
            />
        </div>
        <FolderFormModal
            :open="folderFormOpen"
            :parent-folder-id="id"
            @close="folderFormOpen = false"
            @saved="handleFolderCreated"
        />
        <template #mobile-actions>
            <button
                type="button"
                :disabled="busy || pending"
                @click="openFolderForm"
            >
                <Icon name="solar:add-folder-bold" /> {{ $msg('New folder') }}
            </button>
            <UploadButton
                :text="$msg('Upload Files')"
                mode="file"
                :disabled="busy || pending"
                @files="uploadFilesHere"
            />
            <UploadButton
                :text="$msg('Upload Folder')"
                mode="folder"
                :disabled="busy || pending"
                @folder="uploadFolderHere"
            />
        </template>
        <template #edit>
            <form
                class="folder-edit flex flex-col gap-3"
                @submit.prevent="saveRename"
            >
                <label
                    class="text-sm leading-[inherit] text-foreground"
                    for="folder-name"
                >
                    {{ $msg('Folder name') }}
                </label>
                <input
                    class="min-w-0 rounded-md border border-control-border bg-control px-3 py-2.5
                        text-content focus:border-accent focus:outline-none"
                    id="folder-name"
                    ref="nameInput"
                    v-model="draftName"
                    maxlength="255"
                    required
                    :disabled="busy"
                />
                <span
                    v-if="dirty"
                    class="muted text-[0.8125rem] text-muted"
                >
                    {{ $msg('Unsaved changes') }}
                </span>
                <p
                    v-if="saveError"
                    class="error m-0 text-danger"
                >
                    {{ $msg(saveError || '') }}
                </p>
                <div class="edit-actions flex flex-wrap justify-end gap-3">
                    <button
                        class="min-w-0 cursor-pointer rounded-md border border-control-border bg-control
                            px-3 py-2.5 text-content hover:enabled:bg-divider
                            disabled:cursor-not-allowed disabled:opacity-60"
                        type="button"
                        :disabled="busy"
                        @click="cancelRename"
                    >
                        {{ $msg('Cancel') }}
                    </button>
                    <button
                        type="submit"
                        class="primary min-w-0 cursor-pointer rounded-md border border-primary
                            bg-primary px-3 py-2.5 text-on-primary hover:enabled:bg-primary/85
                            disabled:cursor-not-allowed disabled:opacity-60"
                        :disabled="busy || !dirty"
                    >
                        {{ isSaving ? $msg('Saving...') : $msg('Save') }}
                    </button>
                </div>
            </form>
        </template>
    </DetailsWorkspace>
    <div
        v-else
        class="detail-error p-5 text-content"
    >
        <h1>
            {{ $msg('Unable to load folder') }}
        </h1>
        <p>
            {{ $msg('The folder could not be found or accessed.') }}
        </p>
        <button
            class="min-w-0 cursor-pointer rounded-md border border-control-border bg-control px-3 py-2.5
                text-content hover:enabled:bg-divider disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
            @click="refresh()"
        >
            {{ $msg('Try again') }}
        </button>
        <NuxtLink
            class="ml-3 text-accent"
            :to="returnPage.path"
        >
            {{ $msg('Back to') }} {{ returnPage.name }}
        </NuxtLink>
    </div>
</template>

<script setup lang="ts">
import type { FolderDetails, LibraryItem } from '~~/shared/types/library'
import { formatFileSize, formatFileTime } from '~/utils/file'
import { getFileReturnPage } from '~/utils/fileNavigation'
import { getDroppedUploadItems } from '~/utils/folderUpload'
import { useFileDrop } from '~/composables/ui/useFileDrop'

definePageMeta({
    middleware: 'auth',
    layout: 'user',
    key: route => {
        return route.path
    }
})

const route = useRoute()
const router = useRouter()

const id = route.params.folderId as string

const returnPage = computed(() => {
    return (
        getFileReturnPage(route.query.from) ?? {
            path: '/folders',
            name: 'Folders'
        }
    )
})

const {
    data: folder,
    pending,
    refresh,
    error: fetchError
} = await useFetch<FolderDetails>(`/api/folders/${encodeURIComponent(id)}`, {
    key: `folder-details:${id}`
})

const fileActions = useFileActions(id)
const { isUploading, isProcessing, uploadProgress } = fileActions
const folderActions = useFolderActions()
const { renameFolder, deleteFolder, downloadFolder } = folderActions
const { deleteNote, deleteNotes } = useNoteActions()
const { notifyTrashed } = useTrashActions()
const { addFavorite, removeFavorite } = useFavoriteActions()
const { folders, favorites, fetchFavorites } = useUser()
const { openToast } = useToast()

await fetchFavorites()

const activeTab = ref<'details' | 'edit' | 'share'>(route.query.tab === 'edit' ? 'edit' : 'details')
const folderFormOpen = ref(false)
const draftName = ref(folder.value?.name ?? '')
const nameInput = ref<HTMLInputElement | null>(null)
const isSaving = ref(false)
const working = ref(false)
const saveError = ref('')
const dirty = computed(() => {
    return !!folder.value && draftName.value !== folder.value.name
})

const busy = computed(() => {
    return isSaving.value || working.value || isUploading.value || folderActions.isLoading.value
})

const favoriteIds = computed(() => {
    return favorites.value.flatMap(item => {
        return [item.file_id, item.folder_id, item.note_id].filter((value): value is string => {
            return !!value
        })
    })
})

const isFavorite = computed(() => {
    return favoriteIds.value.includes(id)
})

useDetailsHeader(
    'folder',
    id,
    computed(() => {
        return folder.value?.name ?? 'Folder'
    }),
    returnPage
)

useUnsavedChanges(dirty, isSaving)

watch(folder, (value, previous) => {
    if (value && !previous) {
        draftName.value = value.name
    }
})

const goBack = () => {
    return router.push(returnPage.value.path)
}

const previewUrl = (item: LibraryItem) => {
    return `/api/files/${encodeURIComponent(item.id)}/preview`
}

const refreshContents = async () => {
    await refresh()

    if (fetchError.value) {
        throw new Error(
            localize('The folder was updated, but its contents could not be refreshed. Try again.')
        )
    }
}

const openFolderForm = () => {
    if (!folder.value || busy.value || pending.value) {
        return
    }
    folderFormOpen.value = true
}

const handleFolderCreated = async () => {
    try {
        await refreshContents()
    } catch (error: unknown) {
        openToast(resolveApiError(error), 'error')
    }
}

const cancelRename = () => {
    draftName.value = folder.value?.name ?? ''
    saveError.value = ''
    activeTab.value = 'details'
}

const startRename = async () => {
    activeTab.value = 'edit'

    await nextTick()

    nameInput.value?.focus()
    nameInput.value?.select()
}

const saveRename = async () => {
    if (!folder.value || busy.value || !dirty.value) {
        return
    }

    isSaving.value = true
    saveError.value = ''

    try {
        await renameFolder(id, draftName.value)
        await refreshContents()

        draftName.value = folder.value.name

        const listed = folders.value.find(item => {
            return item.id === id
        })

        if (listed) {
            listed.name = folder.value.name
        }

        activeTab.value = 'details'
        openToast(localize('Folder renamed successfully.'), 'success', {
            notification: {
                get title() {
                    return localize('Folder renamed')
                },
                category: 'library',
                href: '/folders'
            }
        })
    } catch (error: any) {
        saveError.value = resolveApiError(error, localize('Could not rename folder.'))

        openToast(saveError.value, 'error')
    } finally {
        isSaving.value = false
    }
}

const toggleFavorite = () => {
    return itemAction('favorite', {
        id,
        type: 'folder',
        name: folder.value!.name,
        size: '0',
        created_at: null,
        updated_at: null
    })
}

const removeFolder = async () => {
    if (busy.value) {
        return
    }

    working.value = true

    try {
        await deleteFolder(id)

        folders.value = folders.value.filter(item => {
            return item.id !== id
        })

        cancelRename()

        await goBack()
    } catch (error: any) {
        openToast(resolveApiError(error, localize('Could not delete folder.')), 'error')
    } finally {
        working.value = false
    }
}

const openItem = (item: LibraryItem, edit = false) => {
    let base
    if (item.type === 'file') {
        base = 'files'
    } else if (item.type === 'folder') {
        base = 'folders'
    } else {
        base = 'notes'
    }

    return router.push({
        path: `/${base}/${item.id}`,
        query: {
            from: route.fullPath,
            ...(edit
                ? {
                      tab: 'edit'
                  }
                : {})
        }
    })
}

const deleteItem = async (item: LibraryItem) => {
    if (item.type === 'folder') {
        await deleteFolder(item.id)
    } else if (item.type === 'note') {
        await deleteNote(item.id)
    } else {
        await fileActions.deleteFile(item.id)
    }
}

const { setHidden } = useHiddenItems()
const itemAction = async (action: string, item: LibraryItem) => {
    if (busy.value) {
        return
    }

    if (action === 'hide') {
        await setHidden(item.type, item.id, true, refreshContents)
        return
    }

    if (action === 'edit' || (action === 'rename' && item.type === 'note')) {
        return openItem(item, true)
    }

    working.value = true

    try {
        if (action === 'download') {
            if (item.type === 'folder') {
                downloadFolder(item.id)
            } else if (item.type === 'file') {
                await fileActions.downloadFile(item.id)
            } else {
                const link = document.createElement('a')

                link.href = `/api/notes/${encodeURIComponent(item.id)}/download`

                link.download = ''
                link.click()
            }
        } else if (action === 'favorite') {
            if (favoriteIds.value.includes(item.id)) {
                await removeFavorite(item.id, item.type)
            } else {
                await addFavorite(item.id, item.type)
            }

            await fetchFavorites()
        } else if (action === 'copy' && item.type === 'file') {
            await fileActions.copyFile({
                id: item.id,
                mime_type: item.mime_type ?? null,
                original_name: item.original_name ?? item.name
            })
        } else if (action === 'delete') {
            await deleteItem(item)

            await refreshContents()

            return
        } else if (action === 'rename') {
            const extension =
                item.type === 'file' ? (item.original_name?.match(/\.[^.]+$/)?.[0] ?? '') : ''

            const currentName =
                extension && item.name.toLowerCase().endsWith(extension.toLowerCase())
                    ? item.name.slice(0, -extension.length)
                    : item.name

            const name = window.prompt(
                item.type === 'file'
                    ? localize('New name (the extension is preserved)')
                    : localize('New name'),
                currentName
            )

            if (name === null || name === currentName) {
                return
            }

            if (item.type === 'folder') {
                await renameFolder(item.id, name)
            } else {
                await fileActions.renameFile(item.id, name)
            }

            await refreshContents()
        }

        openToast(
            action === 'copy'
                ? localize('Copied to clipboard.')
                : localize('Action completed successfully.'),
            'success'
        )
    } catch (error: any) {
        openToast(resolveApiError(error, localize('The action could not be completed.')), 'error')
    } finally {
        working.value = false
    }
}

const deleteSelected = async (items: LibraryItem[]) => {
    if (busy.value || !items.length) {
        return
    }

    working.value = true

    try {
        const fileIds = items
            .filter(item => {
                return item.type === 'file'
            })
            .map(item => {
                return item.id
            })
        const folderIds = items
            .filter(item => {
                return item.type === 'folder'
            })
            .map(item => {
                return item.id
            })
        const noteIds = items
            .filter(item => {
                return item.type === 'note'
            })
            .map(item => {
                return item.id
            })

        const results = await Promise.allSettled([
            fileActions.deleteFiles(fileIds, {
                notify: false
            }),
            folderActions.deleteFolders(folderIds, {
                notify: false
            }),
            deleteNotes(noteIds, {
                notify: false
            })
        ])

        const successful = results.flatMap(result => {
            return result.status === 'fulfilled' ? [result.value] : []
        })

        const deletedIds = successful.flatMap(result => {
            return result.deletedIds
        })
        const trashIds = successful.flatMap(result => {
            return result.trashIds
        })

        notifyTrashed(
            {
                success: true,
                deletedIds,
                trashIds,
                failedIds: []
            },
            undefined,
            true
        )

        if (deletedIds.length < items.length) {
            openToast(
                localize('{p0} items could not be moved to Trash.', {
                    p0: items.length - deletedIds.length
                }),
                'error'
            )
        }

        await refreshContents()
    } catch (error: any) {
        openToast(resolveApiError(error, localize('Could not refresh folder.')), 'error')
    } finally {
        working.value = false
    }
}

const handleDrop = async (event: DragEvent) => {
    if (busy.value || pending.value || !folder.value || !event.dataTransfer) {
        return
    }

    working.value = true

    try {
        const { files, folderFiles } = await getDroppedUploadItems(event.dataTransfer)

        if (!files.length && !folderFiles.length) {
            openToast(localize('The dropped folders contain no files to upload.'), 'error')

            return
        }

        const uploads: Array<() => Promise<unknown>> = []
        // The files endpoint accepts up to six files per request.
        for (let index = 0; index < files.length; index += 6) {
            const batch = files.slice(index, index + 6)
            uploads.push(() => {
                return fileActions.uploadFiles(batch)
            })
        }

        if (folderFiles.length) {
            uploads.push(() => {
                return folderActions.uploadFolders(folderFiles, undefined, id)
            })
        }

        let completed = 0
        const failures: string[] = []

        for (const upload of uploads) {
            try {
                await upload()
                completed++
            } catch (error: any) {
                failures.push(resolveApiError(error, localize('Upload failed.')))
            }
        }

        if (completed) {
            openToast(
                failures.length
                    ? localize('Some items were uploaded successfully.')
                    : localize('Files and folders uploaded successfully.'),
                'success',
                {
                    notification: {
                        get title() {
                            return localize('Upload complete')
                        },
                        category: 'upload',
                        href: `/folders/${id}`
                    }
                }
            )
        }

        for (const message of new Set(failures)) {
            openToast(message, 'error')
        }

        if (completed) {
            await refreshContents()
        }
    } catch (error: any) {
        openToast(resolveApiError(error, localize('Could not read the dropped items.')), 'error')
    } finally {
        working.value = false
    }
}

const { isDragging, dragenter, dragover, dragleave, drop } = useFileDrop(
    event => {
        void handleDrop(event)
    },
    () => {
        return Boolean(folder.value)
    }
)

const uploadFilesHere = async (files: FileList) => {
    if (busy.value || pending.value) {
        return
    }

    try {
        await fileActions.uploadFiles(files, refreshContents)

        openToast(localize('Files uploaded successfully.'), 'success', {
            notification: {
                get title() {
                    return localize('Upload complete')
                },
                category: 'upload',
                href: '/files'
            }
        })
    } catch (error: any) {
        openToast(resolveApiError(error, localize('Upload failed.')), 'error')
    }
}

const uploadFolderHere = async (directory: FileSystemDirectoryHandle | FileList) => {
    if (busy.value || pending.value) {
        return
    }

    try {
        await folderActions.uploadFolders(directory, refreshContents, id)

        openToast(localize('Folder uploaded successfully.'), 'success', {
            notification: {
                get title() {
                    return localize('Folder upload complete')
                },
                category: 'upload',
                href: '/folders'
            }
        })
    } catch (error: any) {
        openToast(resolveApiError(error, localize('Upload failed.')), 'error')
    }
}

const metadataRows = computed(() => {
    const item = folder.value

    if (!item) {
        return []
    }

    const sharing = item.share
    let sharingStatusLabel
    if (!sharing.url) {
        sharingStatusLabel = localize('Not shared')
    } else if (sharing.isExpired) {
        sharingStatusLabel = localize('Expired')
    } else {
        sharingStatusLabel = localize('Active')
    }

    return [
        {
            get label() {
                return localize('Folder name')
            },
            value: item.name
        },
        {
            get label() {
                return localize('Parent folder')
            },
            value: item.parent?.name ?? 'None'
        },
        {
            get label() {
                return localize('Files count')
            },
            value: item.counts.files
        },
        {
            get label() {
                return localize('Subfolders count')
            },
            value: item.counts.folders
        },
        {
            get label() {
                return localize('Notes count')
            },
            value: item.counts.notes
        },
        {
            get label() {
                return localize('Total size')
            },
            value: formatFileSize(item.totalSize)
        },
        {
            get label() {
                return localize('Created date')
            },
            value: item.created_at ? formatFileTime(item.created_at) : null
        },
        {
            get label() {
                return localize('Modified date')
            },
            value: item.updated_at ? formatFileTime(item.updated_at) : null
        },
        {
            get label() {
                return localize('Favorite status')
            },
            value: isFavorite.value ? 'Favorited' : localize('Not favorited')
        },
        {
            get label() {
                return localize('Share status')
            },
            value: sharingStatusLabel
        },
        {
            get label() {
                return localize('Password protection')
            },
            value: sharing.hasPassword ? localize('Enabled') : localize('Disabled')
        },
        {
            get label() {
                return localize('Link expiration')
            },
            value: sharing.expiresAt
                ? new Date(sharing.expiresAt).toLocaleString(currentLocaleTag())
                : 'Never'
        }
    ]
})
</script>
