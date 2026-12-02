<template>
    <QuickPreviewScope
        :items="quickPreviewItems"
        :selected-ids="selectedNotes"
        class="notes-page flex min-h-0 w-full flex-1 flex-col overflow-hidden bg-transparent"
    >
        <div class="notes-header mb-3 flex shrink-0 flex-col gap-3 p-0">
            <div class="notes-toolbar flex min-w-0 flex-wrap items-center justify-between gap-2">
                <SearchBox
                    class="max-w-128 min-w-0 [flex:1_1_18rem] max-tablet:max-w-none
                        max-tablet:basis-full"
                    v-model="searchQuery"
                    :placeholder="$msg('Search notes...')"
                />
                <div class="toolbar-actions flex min-w-0 flex-wrap items-center gap-2">
                    <UButton
                        to="/offline-notes.html"
                        external
                        color="neutral"
                        variant="outline"
                        class="h-10 pointer-coarse:h-11 max-mobile:h-11"
                        :label="$msg('Offline notes')"
                    />
                    <TagFilter
                        v-model="activeTag"
                        :items="notes"
                    />
                    <SortDropdown v-model="sortMode" />
                    <ViewSwitcher v-model="viewMode" />
                    <UploadButton
                        :text="$msg('Upload')"
                        mode="file"
                        accept=".txt,.md"
                        @files="handleNoteUpload"
                    />
                    <UButton
                        type="button"
                        class="h-10 shrink-0 px-3 whitespace-nowrap pointer-coarse:h-11 max-mobile:h-11"
                        leading-icon="solar:add-circle-linear"
                        :label="$msg('New Note')"
                        @click="createNote"
                    />
                </div>
            </div>
        </div>
        <DataView
            :view-mode="viewMode"
            :is-loading="isInitialLoading"
            :drop-text="$msg('Drop notes to upload')"
            @drop="handleDrop"
        >
            <template #loading>
                <div class="loading-state text-[0.85rem] text-label">
                    {{ $msg('Loading notes...') }}
                </div>
            </template>
            <template
                v-if="!isInitialLoading && filteredNotes.length === 0"
                #empty
            >
                <div
                    class="empty-state flex min-h-48 w-full flex-col items-center justify-center gap-2
                        px-4 py-8 text-center"
                >
                    <Icon
                        name="solar:notebook-bold"
                        size="2.5rem"
                        class="empty-state-icon mb-2 block shrink-0 text-[2.5rem] text-accent"
                    />
                    <strong class="text-sm leading-normal font-semibold text-foreground">
                        {{
                            emptyStateTitle
                        }}
                    </strong>
                    <span
                        class="empty-state-description text-sm leading-normal font-normal text-muted"
                    >
                        {{
                            error ||
                            (notes.length
                                ? $msg('Try a different search.')
                                : $msg('Create your first note to get started.'))
                        }}
                    </span>
                </div>
            </template>
            <template #list>
                <div class="table-scroll min-h-0 flex-1 overflow-x-auto overflow-y-auto">
                    <table
                        class="mobile-item-table notes-table w-full min-w-176 table-fixed
                            border-separate border-spacing-0 border-0 bg-transparent"
                    >
                        <thead>
                            <tr>
                                <th class="file-table-heading w-14 pr-3 pl-4 text-center">
                                    <input
                                        type="checkbox"
                                        class="note-checkbox file-checkbox"
                                        :checked="allSelected"
                                        :indeterminate="partiallySelected"
                                        :disabled="busy"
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
                                    {{ $msg('Size') }}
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
                                v-for="note in paginatedNotes"
                                :key="note.id"
                                :data-preview-id="note.id"
                                tabindex="0"
                                aria-keyshortcuts="Space"
                                :class="{ selected: selectedNotes.includes(note.id) }"
                                @click="openNote(note)"
                                @contextmenu.prevent.stop="openContextMenu($event, note.id)"
                            >
                                <td
                                    class="item-selection-cell h-[4.2rem] w-14 file-table-cell pr-3 pl-4
                                        text-center text-[0.85rem] text-secondary"
                                    @click.stop
                                >
                                    <input
                                        v-model="selectedNotes"
                                        type="checkbox"
                                        class="note-checkbox file-checkbox"
                                        :value="note.id"
                                        :disabled="busy"
                                    />
                                </td>
                                <td
                                    class="item-name-cell h-[4.2rem] w-[42%] file-table-cell
                                        text-[0.85rem] text-secondary"
                                >
                                    <div class="note-name flex items-center gap-3">
                                        <div
                                            class="note-icon flex size-10 shrink-0 items-center
                                                justify-center rounded-md border border-accent/25
                                                bg-accent/12 text-[1.2rem] text-accent"
                                        >
                                            <Icon name="solar:notebook-bold" />
                                        </div>
                                        <div class="note-info flex min-w-0 flex-col gap-1">
                                            <strong
                                                class="truncate text-sm leading-normal font-semibold
                                                    text-foreground"
                                                :title="note.title"
                                            >
                                                {{ note.title }}
                                            </strong>
                                            <span
                                                class="truncate text-xs leading-normal font-normal
                                                    text-muted"
                                            >
                                                {{ formatFileSize(note.size) }} • {{ formatFileTime(note.created_at) }}
                                            </span>
                                        </div>
                                    </div>
                                    <ItemTags :tags="note.tags" />
                                </td>
                                <td
                                    :data-label="$msg('Type')"
                                    class="item-meta-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                >
                                    {{ $msg('Note') }}
                                </td>
                                <td
                                    :data-label="$msg('Size')"
                                    class="item-meta-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                >
                                    {{ formatFileSize(note.size) }}
                                </td>
                                <td
                                    :data-label="$msg('Modified')"
                                    class="item-meta-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                >
                                    {{ formatFileTime(note.updated_at) }}
                                </td>
                                <td
                                    class="item-actions-cell h-[4.2rem] file-table-cell text-[0.85rem]
                                        text-secondary"
                                    @click.stop
                                >
                                    <ItemMenu
                                        :ref="
                                            menu => {
                                                return setNoteMenuRef(note.id, menu)
                                            }
                                        "
                                        hideable
                                        @hide="setHidden('note', note.id)"
                                        type="note"
                                        :actions="
                                            [
                                                'open',
                                                'edit',
                                                'rename',
                                                'download',
                                                'favorite',
                                                'delete'
                                            ]
                                        "
                                        :is-favorite="isNoteFavorite(note.id)"
                                        @open="openNote(note)"
                                        @edit="editNote(note)"
                                        @rename="renameNote(note)"
                                        @download="downloadNote(note)"
                                        @favorite="favoriteNote(note)"
                                        @delete="deleteNote(note)"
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
                        :tags="note.tags"
                        v-for="note in paginatedNotes"
                        :key="note.id"
                        :data-preview-id="note.id"
                        tabindex="0"
                        aria-keyshortcuts="Space"
                        :title="note.title"
                        icon="solar:notebook-bold"
                        :selected="selectedNotes.includes(note.id)"
                        @click="openNote(note)"
                        @contextmenu.prevent.stop="openContextMenu($event, note.id)"
                    >
                        <template #actions>
                            <label
                                class="file-select flex size-8 cursor-pointer items-center
                                    justify-center rounded-full border border-selection-border
                                    bg-selection-surface"
                            >
                                <input
                                    v-model="selectedNotes"
                                    type="checkbox"
                                    class="note-checkbox file-checkbox m-0 size-[1.1rem] cursor-pointer
                                        accent-accent"
                                    :value="note.id"
                                    :disabled="busy"
                                />
                            </label>
                            <ItemMenu
                                :ref="
                                    menu => {
                                        return setNoteMenuRef(note.id, menu)
                                    }
                                "
                                hideable
                                @hide="setHidden('note', note.id)"
                                type="note"
                                :actions="
                                    [
                                        'open',
                                        'edit',
                                        'rename',
                                        'download',
                                        'favorite',
                                        'delete'
                                    ]
                                "
                                :is-favorite="isNoteFavorite(note.id)"
                                @open="openNote(note)"
                                @edit="editNote(note)"
                                @rename="renameNote(note)"
                                @download="downloadNote(note)"
                                @favorite="favoriteNote(note)"
                                @delete="deleteNote(note)"
                            />
                        </template>
                        <template #metadata>
                            <span class="min-w-0 truncate first:shrink-0">
                                {{ formatFileSize(note.size) }}
                            </span> · <span class="min-w-0 truncate first:shrink-0">
                                {{ formatFileTime(note.created_at) }}
                            </span>
                        </template>
                    </ItemGridCard>
                </ItemGrid>
            </template>
        </DataView>
        <UploadProgress
            :active="isUploading"
            :progress="uploadProgress"
            :processing="isProcessing"
            :label="$msg('Uploading notes...')"
        />
        <NoteFormModal
            :open="noteModalOpen"
            :mode="noteModalMode"
            :note="activeNote"
            @close="noteModalOpen = false"
            @saved="handleNoteSaved"
        />
        <Pagination
            v-model="currentPage"
            :total-pages="totalPages"
            :view-mode="viewMode"
        />
        <SelectionToolbar
            :items="selectionItems"
            :busy="busy"
            @clear="selectedNotes = []"
            @delete="handleDeleteSelected"
            @moved="handleSelectionMoved"
        />
    </QuickPreviewScope>
</template>

<script setup lang="ts">
import { formatFileSize, formatFileTime } from '~/utils/file'
import type { ComponentPublicInstance } from 'vue'
import type ItemMenu from '~/components/ui/ItemMenu.vue'

definePageMeta({
    middleware: 'auth',
    layout: 'user'
})

const {
    isLoading,
    isUploading,
    isProcessing,
    isDeleting,
    uploadProgress,
    uploadNote,
    deleteNote: removeNote,
    deleteNotes
} = useNoteActions()

const { openToast } = useToast()
const { notes, favorites, pending, error, fetchAll } = useUser()
const { setHidden } = useHiddenItems()
type NoteItem = (typeof notes.value)[number]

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
const sortMode = ref<'newest' | 'oldest' | 'name-asc' | 'name-desc'>('newest')
const { itemsPerPage } = useBrowsePreferences(viewMode, sortMode)

const filteredNotes = computed(() => {
    const query = searchQuery.value.trim().toLowerCase()

    return notes.value.filter(note => {
        return matchesTaggedSearch(note.title, note.tags, query)
    })
})

const { sortedItems: sortedNotes } = useSort(
    filteredNotes,
    sortMode,
    note => {
        return note.title
    },
    note => {
        return note.created_at
    }
)

const {
    currentPage,
    totalPages,
    paginatedItems: paginatedNotes
} = usePagination(sortedNotes, itemsPerPage)

const { selectedItems: selectedNotes, allSelected, toggleSelectAll } = useSelection(paginatedNotes)

const selectionItems = computed(() => {
    return selectedNotes.value.map(id => {
        return {
            id,
            type: 'note' as const
        }
    })
})

const handleSelectionMoved = async () => {
    selectedNotes.value = []
    await fetchAll()

    if (error.value) {
        openToast(error.value, 'error')
    }
}

const partiallySelected = computed(() => {
    return (
        !allSelected.value &&
        paginatedNotes.value.some(note => {
            return selectedNotes.value.includes(note.id)
        })
    )
})

const isNoteFavorite = (noteId: string) => {
    return favorites.value.some(favorite => {
        return favorite.note_id === noteId
    })
}

const handleDrop = async (event: DragEvent) => {
    const droppedNotes = event.dataTransfer?.files

    if (!droppedNotes?.length) {
        return
    }

    await handleNoteUpload(droppedNotes)
}

const handleNoteUpload = async (files: FileList) => {
    if (!files.length) {
        return
    }

    try {
        await uploadNote(files, async () => {
            await fetchAll()

            if (error.value) {
                throw new Error(error.value)
            }
        })
        openToast(localize('Notes uploaded successfully.'), 'success', {
            notification: {
                get title() {
                    return localize('Notes imported')
                },
                category: 'upload',
                href: '/notes'
            }
        })
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Note upload failed.')), 'error')
    }
}

const noteModalOpen = ref(false)
const noteModalMode = ref<'create' | 'edit'>('create')
const activeNote = ref<NoteItem | null>(null)
const isBulkDeleting = ref(false)
const isFavoriting = ref(false)

const busy = computed(() => {
    return pending.value || isLoading.value || isBulkDeleting.value || isFavoriting.value
})

const isInitialLoading = computed(() => {
    return pending.value && notes.value.length === 0 && !isUploading.value
})

const { addFavorite, removeFavorite } = useFavoriteActions()
const noteMenus = new Map<string, InstanceType<typeof ItemMenu>>()

const setNoteMenuRef = (id: string, menu: Element | ComponentPublicInstance | null) => {
    if (menu) {
        noteMenus.set(id, menu as InstanceType<typeof ItemMenu>)
    } else {
        noteMenus.delete(id)
    }
}

const openContextMenu = (event: MouseEvent, id: string) => {
    noteMenus.get(id)?.openAt(event.clientX, event.clientY)
}

const createNote = () => {
    activeNote.value = null
    noteModalMode.value = 'create'
    noteModalOpen.value = true
}

const openNote = (note: NoteItem) => {
    return navigateTo({
        path: '/notes/' + note.id,
        query: {
            from: '/notes'
        }
    })
}

const editNote = openNote

const renameNote = (note: NoteItem) => {
    return navigateTo({
        path: '/notes/' + note.id,
        query: {
            from: '/notes',
            tab: 'edit'
        }
    })
}

const handleNoteSaved = async () => {
    await fetchAll()

    if (error.value) {
        openToast(error.value, 'error')
    }
}

const downloadNote = (note: NoteItem) => {
    const url = URL.createObjectURL(
        new Blob([note.content], {
            type: 'text/plain;charset=utf-8'
        })
    )

    try {
        const link = document.createElement('a')
        link.href = url
        link.download = `${note.title.replace(/[/\\\0]/g, '_')}.txt`
        document.body.appendChild(link)
        link.click()
        link.remove()
    } finally {
        setTimeout(() => {
            return URL.revokeObjectURL(url)
        }, 1000)
    }
}

const favoriteNote = async (note: NoteItem) => {
    if (isFavoriting.value) {
        return
    }

    isFavoriting.value = true

    try {
        const favorite = isNoteFavorite(note.id)

        if (favorite) {
            await removeFavorite(note.id, 'note')
        } else {
            await addFavorite(note.id, 'note')
        }

        await fetchAll()

        if (error.value) {
            throw new Error(error.value)
        }

        openToast(
            favorite
                ? localize('Note removed from favorites.')
                : localize('Note added to favorites.'),
            'success'
        )
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Could not update favorite.')), 'error')
    } finally {
        isFavoriting.value = false
    }
}

const deleteNote = async (note: NoteItem) => {
    if (isDeleting.value) {
        return
    }

    try {
        await removeNote(note.id)
        notes.value = notes.value.filter(item => {
            return item.id !== note.id
        })
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Could not delete note.')), 'error')
    }
}

const handleDeleteSelected = async () => {
    if (!selectedNotes.value.length || busy.value) {
        return
    }

    isBulkDeleting.value = true

    try {
        const result = await deleteNotes([...selectedNotes.value])
        const deleted = new Set(result.deletedIds)

        notes.value = notes.value.filter(note => {
            return !deleted.has(note.id)
        })
        selectedNotes.value = selectedNotes.value.filter(id => {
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
        openToast(resolveApiError(err, localize('Could not delete selected notes.')), 'error')
    } finally {
        isBulkDeleting.value = false
    }
}

watch(notes, items => {
    const availableIds = new Set(
        items.map(note => {
            return note.id
        })
    )
    selectedNotes.value = selectedNotes.value.filter(id => {
        return availableIds.has(id)
    })
})

watch(totalPages, total => {
    currentPage.value = Math.min(currentPage.value, Math.max(1, total))
})

watch([searchQuery, activeTag, sortMode, viewMode], () => {
    currentPage.value = 1
})
const quickPreviewItems = computed(() => {
    return paginatedNotes.value.map(note => {
        return {
            id: note.id,
            type: 'note' as const,
            name: note.title,
            size: note.size
        }
    })
})
watch(activeTag, () => {
    currentPage.value = 1
    selectedNotes.value = []
})

const emptyStateTitle = computed(() => {
    if (error.value) {
        return localize('Unable to load notes')
    }
    if (notes.value.length) {
        return localize('No matching notes')
    }
    return localize('No notes yet')
})
</script>
