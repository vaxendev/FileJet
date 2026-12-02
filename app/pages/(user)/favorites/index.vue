<template>
    <QuickPreviewScope
        :items="quickPreviewItems"
        :selected-ids="selectedFavorites"
        class="favorites-page flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-transparent"
    >
        <div class="favorites-header mb-3 flex shrink-0 flex-col gap-3 p-0">
            <div
                class="favorites-toolbar flex min-w-0 flex-wrap items-center justify-between gap-2"
            >
                <SearchBox
                    class="max-w-128 min-w-0 [flex:1_1_18rem] max-tablet:max-w-none
                        max-tablet:basis-full"
                    v-model="searchQuery"
                    :placeholder="$msg('Search favorites...')"
                />
                <div class="toolbar-actions flex min-w-0 flex-wrap items-center gap-2">
                    <ViewSwitcher v-model="viewMode" />
                </div>
            </div>
            <div class="favorites-subtoolbar flex flex-wrap items-center justify-between gap-2">
                <ItemFilters
                    v-model="activeCategory"
                    :options="filterOptions"
                />
                <div
                    class="browse-sort-controls ml-auto flex max-w-full flex-wrap items-center
                        justify-end gap-2"
                >
                    <TagFilter
                        v-model="activeTag"
                        :items="
                            favorites.map(item => {
                                return {
                                    tags: getItemTags(item)
                                }
                            })
                        "
                    />
                    <SortDropdown v-model="sortMode" />
                </div>
            </div>
        </div>
        <DataView
            :view-mode="viewMode"
            :is-loading="isInitialLoading"
        >
            <template #loading>
                <div class="loading-state text-[0.85rem] text-label">
                    {{ $msg('Loading favorites...') }}
                </div>
            </template>
            <template
                v-if="!isInitialLoading && filteredFavorites.length === 0"
                #empty
            >
                <div
                    class="empty-state flex min-h-48 w-full flex-col items-center justify-center gap-2
                        px-4 py-8 text-center"
                >
                    <Icon
                        name="solar:star-bold"
                        class="empty-state-icon mb-2 block shrink-0 text-[2.5rem] text-accent"
                    />
                    <strong class="text-sm leading-normal font-semibold text-foreground">
                        {{ emptyTitle }}
                    </strong>
                    <span
                        class="empty-state-description text-sm leading-normal font-normal text-muted"
                    >
                        {{ emptyDescription }}
                    </span>
                </div>
            </template>
            <template #list>
                <div class="table-scroll min-h-0 flex-1 overflow-x-auto overflow-y-auto">
                    <table
                        class="mobile-item-table favorites-table w-full min-w-176 table-fixed
                            border-separate border-spacing-0 border-0 bg-transparent"
                    >
                        <thead>
                            <tr>
                                <th
                                    class="file-table-heading w-14 pr-3 pl-4 text-center"
                                    scope="col"
                                >
                                    <input
                                        type="checkbox"
                                        class="favorite-checkbox file-checkbox"
                                        :checked="allSelected"
                                        :indeterminate="partiallySelected"
                                        :disabled="busy"
                                        @change="toggleSelectAll"
                                    />
                                </th>
                                <th
                                    class="file-table-heading w-[42%]"
                                    scope="col"
                                >
                                    <div class="name-header flex items-center gap-[0.3rem]">
                                        {{ $msg('Name') }}
                                        <Icon
                                            name="solar:sort-vertical-linear"
                                            class="text-base leading-[inherit]"
                                        />
                                    </div>
                                </th>
                                <th
                                    class="file-table-heading"
                                    scope="col"
                                >
                                    {{ $msg('Type') }}
                                </th>
                                <th
                                    class="file-table-heading"
                                    scope="col"
                                >
                                    {{ $msg('Size') }}
                                </th>
                                <th
                                    class="file-table-heading"
                                    scope="col"
                                >
                                    {{ $msg('Added') }}
                                </th>
                                <th
                                    class="file-table-heading"
                                    scope="col"
                                >
                                    {{ $msg('Actions') }}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                class="hover:bg-surface-hover selected:bg-accent/8"
                                v-for="item in paginatedItems"
                                :key="item.id"
                                :data-preview-id="item.id"
                                tabindex="0"
                                aria-keyshortcuts="Space"
                                :class="{ selected: selectedFavorites.includes(item.id) }"
                                @click="openItem(item)"
                                @contextmenu.prevent.stop="openContextMenu($event, item.id)"
                            >
                                <td
                                    class="item-selection-cell h-[4.2rem] w-14 file-table-cell pr-3 pl-4
                                        text-center text-[0.85rem] text-secondary"
                                    @click.stop
                                >
                                    <input
                                        v-model="selectedFavorites"
                                        type="checkbox"
                                        class="favorite-checkbox file-checkbox"
                                        :value="item.id"
                                        :disabled="busy"
                                    />
                                </td>
                                <td
                                    class="item-name-cell h-[4.2rem] w-[42%] file-table-cell
                                        text-[0.85rem] text-secondary"
                                >
                                    <div class="favorite-name flex min-w-0 items-center gap-3">
                                        <div
                                            class="favorite-icon flex size-10 shrink-0 items-center
                                                justify-center rounded-md border border-accent/25
                                                bg-accent/12 text-[1.2rem] text-accent
                                                is-file:border-accent/25 is-file:bg-accent/12
                                                is-file:text-accent is-folder:border-accent/25
                                                is-folder:bg-accent/12 is-folder:text-accent"
                                            :class="getItemType(item)"
                                        >
                                            <Icon :name="itemIcon(item)" />
                                        </div>
                                        <div class="favorite-info flex min-w-0 flex-col gap-1">
                                            <strong
                                                class="truncate text-sm leading-normal font-semibold
                                                    text-foreground"
                                                :title="getItemName(item)"
                                            >
                                                {{ getItemName(item) }}
                                            </strong>
                                            <span
                                                class="truncate text-xs leading-normal font-normal
                                                    text-muted"
                                            >
                                                {{ getItemSize(item) }} · {{ formatFileTime(item.created_at) }}
                                            </span>
                                        </div>
                                    </div>
                                    <ItemTags :tags="getItemTags(item)" />
                                </td>
                                <td
                                    :data-label="$msg('Type')"
                                    class="item-meta-cell favorite-type h-[4.2rem] file-table-cell
                                        text-[0.85rem] text-secondary capitalize"
                                >
                                    {{ getItemType(item) }}
                                </td>
                                <td
                                    :data-label="$msg('Size')"
                                    class="item-meta-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                >
                                    {{ getItemSize(item) }}
                                </td>
                                <td
                                    :data-label="$msg('Added')"
                                    class="item-meta-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                >
                                    {{ formatFileTime(item.created_at) }}
                                </td>
                                <td
                                    class="item-actions-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                    @click.stop
                                >
                                    <ItemMenu
                                        :ref="
                                            menu => {
                                                return setMenuRef(item.id, menu)
                                            }
                                        "
                                        hideable
                                        @hide="setHidden(getItemType(item), getItemId(item))"
                                        :type="getItemType(item)"
                                        :actions="[...getItemActions(item)]"
                                        :is-favorite="true"
                                        @open="openItem(item)"
                                        @edit="openItem(item)"
                                        @rename="renameItem(item)"
                                        @favorite="handleRemove(item)"
                                        @delete="handleDelete(item)"
                                        @download="handleDownload(item)"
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
                        :tags="getItemTags(item)"
                        v-for="item in paginatedItems"
                        :key="item.id"
                        :data-preview-id="item.id"
                        tabindex="0"
                        aria-keyshortcuts="Space"
                        :title="getItemName(item)"
                        :icon="itemIcon(item)"
                        :selected="selectedFavorites.includes(item.id)"
                        @click="openItem(item)"
                        @contextmenu.prevent.stop="openContextMenu($event, item.id)"
                    >
                        <template
                            v-if="hasMediaPreview(item)"
                            #preview
                        >
                            <img
                                v-if="item.files?.mime_type?.startsWith('image/')"
                                :src="`/api/files/${item.file_id}/preview`"
                                :alt="getItemName(item)"
                                loading="lazy"
                                class="file-preview-image block size-full object-cover
                                    transition-transform duration-250
                                    group-hover/file-card:scale-[1.035]"
                            />
                            <template v-else>
                                <div
                                    class="video-play-icon pointer-events-none absolute inset-0 z-1 grid
                                        place-items-center text-[2.5rem] text-on-primary"
                                >
                                    <Icon name="solar:play-bold" />
                                </div>
                                <video
                                    :src="`/api/files/${item.file_id}/preview`"
                                    class="file-preview-image block size-full object-cover
                                        transition-transform duration-250
                                        group-hover/file-card:scale-[1.035]"
                                    preload="metadata"
                                    muted
                                    playsinline
                                />
                            </template>
                        </template>
                        <template #actions>
                            <label
                                class="file-select flex size-8 cursor-pointer items-center
                                    justify-center rounded-full border border-selection-border
                                    bg-selection-surface"
                            >
                                <input
                                    v-model="selectedFavorites"
                                    type="checkbox"
                                    class="favorite-checkbox file-checkbox m-0 size-[1.1rem]
                                        cursor-pointer accent-accent"
                                    :value="item.id"
                                    :disabled="busy"
                                />
                            </label>
                            <ItemMenu
                                :ref="
                                    menu => {
                                        return setMenuRef(item.id, menu)
                                    }
                                "
                                hideable
                                @hide="setHidden(getItemType(item), getItemId(item))"
                                :type="getItemType(item)"
                                :actions="[...getItemActions(item)]"
                                :is-favorite="true"
                                @open="openItem(item)"
                                @edit="openItem(item)"
                                @rename="renameItem(item)"
                                @favorite="handleRemove(item)"
                                @delete="handleDelete(item)"
                                @download="handleDownload(item)"
                            />
                        </template>
                        <template #metadata>
                            <span
                                class="favorite-type min-w-0 truncate capitalize first:shrink-0"
                            >{{ getItemType(item) }}</span> · <span class="min-w-0 truncate first:shrink-0">
                                {{ getItemSize(item) }}
                            </span> · <span class="min-w-0 truncate first:shrink-0">
                                {{ formatFileTime(item.created_at) }}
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
            :busy="busy"
            @clear="selectedFavorites = []"
            @delete="handleDeleteSelected"
            @moved="handleSelectionMoved"
        />
    </QuickPreviewScope>
</template>

<script setup lang="ts">
import type { ComponentPublicInstance } from 'vue'
import type ItemMenu from '~/components/ui/ItemMenu.vue'
import type { TrashMoveResult } from '~~/shared/types/trash'
import { getItemIcon, getItemName, getItemType, getItemId, getItemActions } from '~/utils/favorite'
import { getFileIcon, formatFileSize, formatFileTime } from '~/utils/file'

definePageMeta({
    middleware: 'auth',
    layout: 'user'
})

const { openToast } = useToast()
const { removeFavorite } = useFavoriteActions()
const { notifyTrashed } = useTrashActions()
const fileActions = useFileActions()
const folderActions = useFolderActions()
const noteActions = useNoteActions()
const { favorites, pending, error, fetchAll } = useUser()
const { setHidden } = useHiddenItems()

type FavoriteItem = (typeof favorites.value)[number]

await fetchAll()

if (error.value) {
    openToast(error.value, 'error')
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
const activeCategory = ref('All')
const filterOptions = ['All', 'Files', 'Folders', 'Notes'] as const
const sortMode = ref<'newest' | 'oldest' | 'name-asc' | 'name-desc'>('newest')
const { itemsPerPage } = useBrowsePreferences(viewMode, sortMode)
const isRemoving = ref(false)
const isBulkDeleting = ref(false)

const busy = computed(() => {
    return (
        pending.value ||
        isRemoving.value ||
        isBulkDeleting.value ||
        fileActions.isLoading.value ||
        folderActions.isLoading.value ||
        noteActions.isLoading.value
    )
})

const isInitialLoading = computed(() => {
    return pending.value && favorites.value.length === 0
})

const filteredFavorites = computed(() => {
    const query = searchQuery.value.trim().toLowerCase()
    const categories = {
        file: 'Files',
        folder: 'Folders',
        note: 'Notes'
    }

    return favorites.value.filter(item => {
        const category = categories[getItemType(item)]
        const matchesCategory = activeCategory.value === 'All' || activeCategory.value === category
        const matchesSearch = matchesTaggedSearch(getItemName(item), getItemTags(item), query)

        return matchesCategory && matchesSearch
    })
})

const emptyTitle = computed(() => {
    if (error.value) {
        return localize('Unable to load favorites')
    }
    if (favorites.value.length) {
        return localize('No matching favorites')
    }

    return localize('No favorites yet')
})

const emptyDescription = computed(() => {
    if (error.value) {
        return error.value
    }
    if (favorites.value.length) {
        return localize('Try a different search or filter.')
    }

    return localize('Your favorite files, folders and notes will appear here.')
})

const { sortedItems: sortedFavorites } = useSort(
    filteredFavorites,
    sortMode,
    item => {
        return getItemName(item)
    },
    item => {
        return item.created_at
    }
)

const { currentPage, totalPages, paginatedItems } = usePagination(sortedFavorites, itemsPerPage)
const {
    selectedItems: selectedFavorites,
    allSelected,
    toggleSelectAll
} = useSelection(paginatedItems)

const partiallySelected = computed(() => {
    return (
        !allSelected.value &&
        paginatedItems.value.some(item => {
            return selectedFavorites.value.includes(item.id)
        })
    )
})

const selectionItems = computed(() => {
    return favorites.value
        .filter(item => {
            return selectedFavorites.value.includes(item.id)
        })
        .map(item => {
            return {
                id: getItemId(item),
                type: getItemType(item)
            }
        })
})

const menus = new Map<string, InstanceType<typeof ItemMenu>>()

const setMenuRef = (id: string, menu: Element | ComponentPublicInstance | null) => {
    if (menu) {
        menus.set(id, menu as InstanceType<typeof ItemMenu>)
    } else {
        menus.delete(id)
    }
}

const openContextMenu = (event: MouseEvent, id: string) => {
    if (busy.value) {
        return
    }

    menus.get(id)?.openAt(event.clientX, event.clientY)
}

const itemIcon = (item: FavoriteItem) => {
    if (item.files) {
        return getFileIcon(item.files.mime_type, item.files.original_name)
    }

    return getItemIcon(item)
}

const hasMediaPreview = (item: FavoriteItem) => {
    const mimeType = item.files?.mime_type

    return Boolean(mimeType?.startsWith('image/') || mimeType?.startsWith('video/'))
}

const getItemSize = (item: FavoriteItem) => {
    const size = item.files?.size ?? item.notes?.size

    return size == null ? '-' : formatFileSize(size)
}

const itemPath = (item: FavoriteItem) => {
    const routes = {
        file: 'files',
        folder: 'folders',
        note: 'notes'
    }

    return `/${routes[getItemType(item)]}/${getItemId(item)}`
}

const openItem = (item: FavoriteItem) => {
    return navigateTo({
        path: itemPath(item),
        query: {
            from: '/favorites'
        }
    })
}

const renameItem = (item: FavoriteItem) => {
    return navigateTo({
        path: itemPath(item),
        query: {
            from: '/favorites',
            tab: 'edit'
        }
    })
}

const handleRemove = async (item: FavoriteItem) => {
    if (busy.value) {
        return
    }

    isRemoving.value = true

    try {
        await removeFavorite(getItemId(item), getItemType(item))
        await fetchAll()

        if (error.value) {
            throw new Error(error.value)
        }

        openToast(localize('Removed from favorites.'), 'success')
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Could not remove from favorites.')), 'error')
    } finally {
        isRemoving.value = false
    }
}

const handleDownload = async (item: FavoriteItem) => {
    try {
        const type = getItemType(item)
        const id = getItemId(item)

        if (type === 'file') {
            await fileActions.downloadFile(id)
        } else if (type === 'folder') {
            folderActions.downloadFolder(id)
        } else {
            const link = document.createElement('a')
            link.href = `/api/notes/${encodeURIComponent(id)}/download`
            link.download = ''

            document.body.appendChild(link)
            link.click()
            link.remove()
        }
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Item could not be downloaded.')), 'error')
    }
}

const handleDelete = async (item: FavoriteItem) => {
    if (busy.value) {
        return
    }

    try {
        const type = getItemType(item)
        const id = getItemId(item)

        if (type === 'file') {
            await fileActions.deleteFile(id)
        } else if (type === 'folder') {
            await folderActions.deleteFolder(id)
        } else {
            await noteActions.deleteNote(id)
        }
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Could not move item to Trash.')), 'error')
    }
}

const handleDeleteSelected = async () => {
    if (busy.value || !selectionItems.value.length) {
        return
    }

    isBulkDeleting.value = true

    const selected = [...selectionItems.value]
    const combined: TrashMoveResult = {
        success: true,
        deletedIds: [],
        failedIds: [],
        trashIds: []
    }
    const deleteActions = {
        file: fileActions.deleteFiles,
        note: noteActions.deleteNotes,
        folder: folderActions.deleteFolders
    }

    try {
        // Delete selected children before folders so overlapping selections remain valid.
        for (const type of ['file', 'note', 'folder'] as const) {
            const ids = selected
                .filter(item => {
                    return item.type === type
                })
                .map(item => {
                    return item.id
                })

            if (!ids.length) {
                continue
            }

            try {
                const result = await deleteActions[type](ids, {
                    notify: false
                })
                combined.deletedIds.push(...result.deletedIds)
                combined.failedIds.push(...result.failedIds)
                combined.trashIds.push(...result.trashIds)
            } catch {
                combined.failedIds.push(...ids)
            }
        }

        notifyTrashed(combined, undefined, true)

        if (combined.failedIds.length) {
            openToast(
                localize('{p0} items could not be moved to Trash.', {
                    p0: combined.failedIds.length
                }),
                'error'
            )
        }
    } finally {
        isBulkDeleting.value = false
    }
}

const handleSelectionMoved = async () => {
    selectedFavorites.value = []
    await fetchAll()

    if (error.value) {
        openToast(error.value, 'error')
    }
}

watch(favorites, items => {
    const availableIds = new Set(
        items.map(item => {
            return item.id
        })
    )
    selectedFavorites.value = selectedFavorites.value.filter(id => {
        return availableIds.has(id)
    })
})

watch(totalPages, total => {
    currentPage.value = Math.min(currentPage.value, Math.max(1, total))
})

watch([searchQuery, activeCategory, viewMode, sortMode], () => {
    currentPage.value = 1
})
const quickPreviewItems = computed(() => {
    return paginatedItems.value.map(item => {
        return {
            id: item.id,
            resourceId: getItemId(item),
            type: getItemType(item),
            name: getItemName(item),
            mime_type: item.files?.mime_type,
            size: item.files?.size ?? item.notes?.size
        }
    })
})
function getItemTags(item: FavoriteItem) {
    return item.files?.tags ?? item.folders?.tags ?? item.notes?.tags ?? []
}
watch(activeTag, () => {
    currentPage.value = 1
    selectedFavorites.value = []
})
</script>
