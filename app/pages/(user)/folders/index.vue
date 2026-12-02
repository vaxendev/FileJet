<template>
    <div class="folders-page flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-transparent">
        <div class="folders-header mb-3 flex shrink-0 flex-col gap-3 p-0">
            <div
                class="folders-toolbar flex min-w-0 flex-wrap items-center justify-between gap-2"
            >
                <SearchBox
                    class="min-w-0 [flex:1_1_12rem] max-tablet:box-border max-tablet:w-full
                        max-tablet:basis-full"
                    v-model="searchQuery"
                    :placeholder="$msg('Search folders...')"
                />
                <div class="toolbar-actions flex min-w-0 flex-wrap items-center gap-2">
                    <TagFilter
                        v-model="activeTag"
                        :items="folders"
                    />
                    <SortDropdown v-model="sortMode" />
                    <ViewSwitcher v-model="viewMode" />
                    <UploadButton
                        :text="$msg('Upload')"
                        mode="folder"
                        @folder="handleFolders"
                    />
                    <UButton
                        type="button"
                        class="h-10 shrink-0 px-3 whitespace-nowrap pointer-coarse:h-11 max-mobile:h-11"
                        leading-icon="solar:add-folder-linear"
                        :label="$msg('New Folder')"
                        :disabled="pending || folderActions.isLoading.value"
                        @click="createFolder"
                    />
                </div>
            </div>
        </div>
        <DataView
            :view-mode="viewMode"
            :is-dragging="isDragging"
            :is-loading="pending"
            :drop-text="$msg('Drop folders to upload')"
            @dragover="isDragging = true"
            @dragleave="isDragging = false"
            @drop="handleDrop"
        >
            <template #loading>
                <div
                    class="loading-state flex flex-col items-center gap-[0.8rem] text-[0.85rem]
                        text-label"
                >
                    <span
                        class="loading-spinner size-8 animate-spin rounded-full border-3 border-divider
                            border-t-primary [animation-duration:0.8s] motion-reduce:animate-none"
                    />
                    <span>
                        {{ $msg('Loading folders...') }}
                    </span>
                </div>
            </template>
            <template
                v-if="!pending && filteredFolders.length === 0"
                #empty
            >
                <div
                    class="empty-state flex min-h-48 w-full flex-col items-center justify-center gap-2
                        px-4 py-8 text-center"
                >
                    <Icon
                        name="solar:folder-linear"
                        size="2.5rem"
                        class="empty-state-icon empty-state-folder-icon mb-2 block shrink-0
                            text-[2.5rem] text-accent"
                    />
                    <strong class="text-sm leading-normal font-semibold text-foreground">
                        {{
                            folders.length
                                ? $msg('No matching folders')
                                : $msg('No folders yet')
                        }}
                    </strong>
                    <span
                        class="empty-state-description text-sm leading-normal font-normal text-muted"
                    >
                        {{
                            folders.length
                                ? $msg('Try a different search.')
                                : $msg('Create your first folder to organize your files.')
                        }}
                    </span>
                </div>
            </template>
            <template #list>
                <div class="table-scroll min-h-0 flex-1 overflow-x-auto overflow-y-auto">
                    <table
                        class="mobile-item-table folders-table w-full min-w-176 table-fixed
                            border-separate border-spacing-0 rounded-none border-0 bg-transparent"
                    >
                        <thead>
                            <tr>
                                <th class="file-table-heading w-14 pr-3 pl-4 text-center">
                                    <input
                                        type="checkbox"
                                        class="folder-checkbox file-checkbox"
                                        :checked="allSelected"
                                        :indeterminate="partiallySelected"
                                        :disabled="pending"
                                        @change="toggleSelectAll"
                                    />
                                </th>
                                <th class="file-table-heading w-[42%]">
                                    <div class="name-header flex items-center gap-[0.3rem]">
                                        {{ $msg('Name') }}
                                        <Icon
                                            name="solar:sort-vertical-linear"
                                            class="text-base leading-[inherit]"
                                        />
                                    </div>
                                </th>
                                <th class="file-table-heading">
                                    {{ $msg('Type') }}
                                </th>
                                <th class="file-table-heading">
                                    {{ $msg('Created') }}
                                </th>
                                <th class="file-table-heading">
                                    {{ $msg('Modified') }}
                                </th>
                                <th class="file-table-heading">
                                    {{ $msg('Actions') }}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                class="hover:bg-surface-hover selected:bg-accent/8"
                                v-for="folder in paginatedFolders"
                                :key="folder.id"
                                :class="{ selected: selectedFolders.includes(folder.id) }"
                                @click="openFolder(folder)"
                                @contextmenu.prevent.stop="openContextMenu($event, folder.id)"
                            >
                                <td
                                    class="item-selection-cell h-[4.2rem] w-14 file-table-cell pr-3 pl-4
                                        text-center text-[0.85rem] text-secondary"
                                    @click.stop
                                >
                                    <input
                                        v-model="selectedFolders"
                                        type="checkbox"
                                        class="folder-checkbox file-checkbox"
                                        :value="folder.id"
                                        :disabled="pending"
                                    />
                                </td>
                                <td
                                    class="item-name-cell h-[4.2rem] w-[42%] file-table-cell
                                        text-[0.85rem] text-secondary"
                                >
                                    <div class="folder-name flex items-center gap-3">
                                        <div
                                            class="folder-icon flex size-10 shrink-0 items-center
                                                justify-center rounded-md border border-primary
                                                bg-primary text-[1.2rem] text-on-primary"
                                        >
                                            <Icon name="solar:folder-bold" />
                                        </div>
                                        <div class="folder-info flex min-w-0 flex-col gap-1">
                                            <strong
                                                class="truncate text-sm leading-normal font-semibold
                                                    text-foreground"
                                                :title="folder.name"
                                            >
                                                {{ folder.name }}
                                            </strong>
                                            <span
                                                class="truncate text-xs leading-normal font-normal
                                                    text-muted"
                                            >
                                                {{ $msg('Folder •') }}
                                                {{ formatFileTime(folder.created_at) }}
                                            </span>
                                        </div>
                                    </div>
                                    <ItemTags :tags="folder.tags" />
                                </td>
                                <td
                                    :data-label="$msg('Type')"
                                    class="item-meta-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                >
                                    {{ $msg('Folder') }}
                                </td>
                                <td
                                    :data-label="$msg('Created')"
                                    class="item-meta-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                >
                                    {{ formatFileTime(folder.created_at) }}
                                </td>
                                <td
                                    :data-label="$msg('Modified')"
                                    class="item-meta-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                >
                                    {{ formatFileTime(folder.updated_at) }}
                                </td>
                                <td
                                    class="item-actions-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                    @click.stop
                                >
                                    <ItemMenu
                                        :ref="
                                            menu => {
                                                return setFolderMenuRef(folder.id, menu)
                                            }
                                        "
                                        hideable
                                        @hide="setHidden('folder', folder.id)"
                                        type="folder"
                                        :actions="
                                            [
                                                'open',
                                                'download',
                                                'rename',
                                                'favorite',
                                                'delete'
                                            ]
                                        "
                                        :is-favorite="isFolderFavorite(folder.id)"
                                        @open="openFolder(folder)"
                                        @download="downloadFolder(folder)"
                                        @rename="renameFolder(folder)"
                                        @favorite="favoriteFolder(folder)"
                                        @delete="deleteFolder(folder)"
                                    />
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </template>
            <template #grid>
                <ItemGrid>
                    <ItemGridCard
                        :tags="folder.tags"
                        v-for="folder in paginatedFolders"
                        :key="folder.id"
                        :title="folder.name"
                        icon="solar:folder-bold"
                        :selected="selectedFolders.includes(folder.id)"
                        @click="openFolder(folder)"
                        @contextmenu.prevent.stop="openContextMenu($event, folder.id)"
                    >
                        <template #actions>
                            <label
                                class="file-select flex size-8 cursor-pointer items-center
                                    justify-center rounded-full border border-selection-border
                                    bg-selection-surface"
                            >
                                <input
                                    v-model="selectedFolders"
                                    type="checkbox"
                                    class="folder-checkbox file-checkbox m-0 size-[1.1rem]
                                        cursor-pointer accent-accent"
                                    :value="folder.id"
                                    :disabled="pending"
                                />
                            </label>
                            <ItemMenu
                                :ref="
                                    menu => {
                                        return setFolderMenuRef(folder.id, menu)
                                    }
                                "
                                hideable
                                @hide="setHidden('folder', folder.id)"
                                type="folder"
                                :actions="['open', 'rename', 'download', 'favorite', 'delete']"
                                :is-favorite="isFolderFavorite(folder.id)"
                                @open="openFolder(folder)"
                                @rename="renameFolder(folder)"
                                @download="downloadFolder(folder)"
                                @favorite="favoriteFolder(folder)"
                                @delete="deleteFolder(folder)"
                            />
                        </template>
                        <template #metadata>
                            <span class="min-w-0 truncate first:shrink-0">
                                {{ $msg('Folder') }}
                            </span> · <span class="min-w-0 truncate first:shrink-0">
                                {{ formatFileTime(folder.created_at) }}
                            </span>
                        </template>
                    </ItemGridCard>
                </ItemGrid>
            </template>
        </DataView>
        <Pagination
            v-model="currentPage"
            :total-pages="totalPages"
            :view-mode="viewMode"
        />
        <SelectionToolbar
            :items="selectionItems"
            :busy="pending || folderActions.isLoading.value"
            :current-folder-id="null"
            @clear="selectedFolders = []"
            @delete="handleDeleteSelected"
            @moved="handleSelectionMoved"
        />
        <FolderFormModal
            :open="folderModalOpen"
            @close="folderModalOpen = false"
            @saved="handleFolderSaved"
        />
    </div>
</template>

<script setup lang="ts">
import { formatFileTime } from '~/utils/file'
import { ref, type ComponentPublicInstance } from 'vue'
import FolderFormModal from '~/components/ui/FolderFormModal.vue'
import type ItemMenu from '~/components/ui/ItemMenu.vue'

definePageMeta({
    middleware: 'auth',
    layout: 'user'
})

const { openToast } = useToast()
const folderActions = useFolderActions()
const { uploadFolders } = folderActions
const { addFavorite, removeFavorite } = useFavoriteActions()

const { folders, favorites, pending, error, fetchAll } = useUser()
const { setHidden } = useHiddenItems()
type FolderItem = (typeof folders.value)[number]
const folderModalOpen = ref(false)

const createFolder = (): void => {
    if (pending.value || folderActions.isLoading.value) {
        return
    }

    folderModalOpen.value = true
}

await fetchAll()

if (error.value) {
    openToast(error.value, 'error')
}

const folderMenus = new Map<string, InstanceType<typeof ItemMenu>>()

const setFolderMenuRef = (id: string, menu: Element | ComponentPublicInstance | null) => {
    if (menu) {
        folderMenus.set(id, menu as InstanceType<typeof ItemMenu>)
    } else {
        folderMenus.delete(id)
    }
}

const openContextMenu = (event: MouseEvent, id: string) => {
    folderMenus.get(id)?.openAt(event.clientX, event.clientY)
}

const activeTag = ref('')
const matchesTaggedSearch = (name: string, tags: string[] | undefined, value: string) => {
    const query = value.trim().normalize('NFKC').toLowerCase()
    const values = tags ?? []
    if (
        activeTag.value &&
        !values.some(tag => {
            return tag.toLowerCase() === activeTag.value
        })
    ) {
        return false
    }
    if (query.startsWith('#')) {
        return values.some(tag => {
            return tag.toLowerCase() === query.slice(1)
        })
    }
    return [name, ...values].some(text => {
        return text.toLowerCase().includes(query)
    })
}
const searchQuery = ref('')
const viewMode = ref<'list' | 'grid'>('grid')

const isDragging = ref(false)

const handleDrop = (event: DragEvent) => {
    isDragging.value = false

    const droppedFolders = event.dataTransfer?.files

    if (!droppedFolders?.length) {
        return
    }

    handleFolders(droppedFolders)
}

const filteredFolders = computed(() => {
    return folders.value.filter(folder => {
        const matchesSearch = matchesTaggedSearch(folder.name, folder.tags, searchQuery.value)

        return matchesSearch
    })
})

const sortMode = ref<'newest' | 'oldest' | 'name-asc' | 'name-desc'>('newest')
const { itemsPerPage } = useBrowsePreferences(viewMode, sortMode)

const { sortedItems: sortedFolders } = useSort(
    filteredFolders,
    sortMode,
    folder => {
        return folder.name
    },
    folder => {
        return folder.created_at
    }
)

const handleFolders = async (folder: FileSystemDirectoryHandle | FileList) => {
    try {
        await uploadFolders(folder, fetchAll)
        openToast(localize('Folder uploaded successfully.'), 'success', {
            notification: {
                get title() {
                    return localize('Folder upload complete')
                },
                category: 'upload',
                href: '/folders'
            }
        })
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Folder upload failed.')), 'error')
    }
}

const openFolder = (folder: FolderItem) => {
    return navigateTo({
        path: '/folders/' + folder.id,
        query: {
            from: '/folders'
        }
    })
}

const downloadFolder = (folder: FolderItem) => {
    return folderActions.downloadFolder(folder.id)
}

const renameFolder = (folder: FolderItem) => {
    return navigateTo({
        path: '/folders/' + folder.id,
        query: {
            from: '/folders',
            tab: 'edit'
        }
    })
}

const favoriteFolder = async (folder: FolderItem) => {
    try {
        if (isFolderFavorite(folder.id)) {
            await removeFavorite(folder.id, 'folder')
        } else {
            await addFavorite(folder.id, 'folder')
        }

        await fetchAll()

        if (error.value) {
            throw new Error(error.value)
        }

        openToast(localize('Favorite updated.'), 'success')
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Could not update favorite.')), 'error')
    }
}

const deleteFolder = async (folder: FolderItem) => {
    if (folderActions.isDeleting.value) {
        return
    }

    try {
        await folderActions.deleteFolder(folder.id)
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Could not delete folder.')), 'error')
    }
}

const {
    currentPage,
    totalPages,
    paginatedItems: paginatedFolders
} = usePagination(sortedFolders, itemsPerPage)

const handleFolderSaved = async (): Promise<void> => {
    searchQuery.value = ''
    sortMode.value = 'newest'
    currentPage.value = 1
    await fetchAll()

    if (error.value) {
        openToast(error.value, 'error')
    }
}

const {
    selectedItems: selectedFolders,
    allSelected,
    toggleSelectAll
} = useSelection(paginatedFolders)

const selectionItems = computed(() => {
    return selectedFolders.value.map(id => {
        return {
            id,
            type: 'folder' as const
        }
    })
})

const handleSelectionMoved = async () => {
    selectedFolders.value = []
    await fetchAll()

    if (error.value) {
        openToast(error.value, 'error')
    }
}

const partiallySelected = computed(() => {
    return (
        !allSelected.value &&
        paginatedFolders.value.some(folder => {
            return selectedFolders.value.includes(folder.id)
        })
    )
})

const isFolderFavorite = (folderId: string) => {
    return favorites.value.some(favorite => {
        return favorite.folder_id === folderId
    })
}

const handleDeleteSelected = async () => {
    if (!selectedFolders.value.length || pending.value || folderActions.isDeleting.value) {
        return
    }

    try {
        const result = await folderActions.deleteFolders([...selectedFolders.value])
        const deleted = new Set(result.deletedIds)

        selectedFolders.value = selectedFolders.value.filter(id => {
            return !deleted.has(id)
        })

        if (result.failedIds.length) {
            openToast(
                localize('{p0} items could not be moved to Trash.', {
                    p0: result.failedIds.length
                }),
                'error'
            )
        }
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Could not delete folders.')), 'error')
    }
}

watch(folders, items => {
    const availableIds = new Set(
        items.map(folder => {
            return folder.id
        })
    )
    selectedFolders.value = selectedFolders.value.filter(id => {
        return availableIds.has(id)
    })
})

watch(totalPages, total => {
    currentPage.value = Math.min(currentPage.value, Math.max(1, total))
})

watch([searchQuery, activeTag, sortMode, viewMode], () => {
    currentPage.value = 1
})
watch(activeTag, () => {
    currentPage.value = 1
    selectedFolders.value = []
})
</script>
