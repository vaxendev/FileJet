<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            class="move-modal max-h-[calc(100dvh_-_2rem)] w-[min(34rem,_calc(100vw_-_2rem))]
                overflow-y-auto rounded-[20px] border border-control-border bg-surface p-0
                text-foreground shadow-[0_24px_80px_#0008] backdrop:bg-[#0009]"
            @cancel.prevent="close"
            v-on="backdrop"
        >
            <div class="modal-content p-5">
                <div class="modal-heading flex items-start justify-between gap-4">
                    <div>
                        <h2
                            class="m-0 text-[1.1rem]"
                            :id="`${id}-title`"
                        >
                            {{ $countMsg('moveItems', items.length) }}
                        </h2>
                        <p class="text-[0.8125rem] leading-normal text-heading-muted">
                            {{
                                $msg(
                                    'Choose the folder you want to move your selection to.'
                                )
                            }}
                        </p>
                    </div>
                    <button
                        type="button"
                        class="close-button inline-flex min-h-8 w-8 shrink-0 cursor-pointer items-center
                            justify-center gap-2 rounded-lg border-0 bg-transparent p-0 text-sm
                            text-content focus-visible:outline-2 focus-visible:-outline-offset-2
                            focus-visible:outline-accent hover:enabled:bg-control-border
                            disabled:cursor-not-allowed disabled:opacity-40"
                        :disabled="isMoving"
                        @click="close"
                    >
                        <Icon name="solar:close-circle-linear" />
                    </button>
                </div>
                <nav
                    class="breadcrumbs mt-2 mr-0 mb-3 ml-0 flex items-center gap-1 overflow-x-auto"
                >
                    <button
                        class="move-breadcrumb"
                        type="button"
                        :disabled="isMoving"
                        @click="navigate(null)"
                    >
                        {{ $msg('My files') }}
                    </button>
                    <template
                        v-for="folder in breadcrumbs"
                        :key="folder.id"
                    >
                        <Icon
                            class="shrink-0 text-muted"
                            name="solar:alt-arrow-right-linear"
                        />
                        <button
                            class="move-breadcrumb"
                            type="button"
                            :disabled="isMoving"
                            @click="navigate(folder.id)"
                        >
                            {{ folder.name }}
                        </button>
                    </template>
                </nav>
                <label
                    class="search-field flex min-h-10 items-center gap-2 rounded-lg border
                        border-control-border bg-canvas px-3 py-0 text-muted
                        focus-within:border-accent"
                >
                    <Icon name="solar:magnifier-linear" />
                    <input
                        class="min-w-0 flex-1 border-0 bg-transparent px-0 py-[0.6rem] text-sm
                            leading-[inherit] text-foreground outline-none"
                        ref="searchInput"
                        v-model="search"
                        type="search"
                        :placeholder="$msg('Search folders here...')"
                        :disabled="isMoving"
                    />
                </label>
                <div class="folder-list mt-3 max-h-72 min-h-40 overflow-y-auto">
                    <p
                        v-if="loading"
                        class="list-message flex min-h-36 flex-col items-center justify-center px-4 py-0
                            text-center text-[0.8125rem] leading-normal text-heading-muted"
                    >
                        {{ $msg('Loading folders...') }}
                    </p>
                    <div
                        v-else-if="loadError"
                        class="list-message flex min-h-36 flex-col items-center justify-center px-4 py-0
                            text-center"
                    >
                        <p class="text-[0.8125rem] leading-normal text-heading-muted">
                            {{ $msg(loadError || '') }}
                        </p>
                        <button
                            class="move-button"
                            type="button"
                            @click="loadFolders"
                        >
                            {{ $msg('Try again') }}
                        </button>
                    </div>
                    <template v-else>
                        <button
                            v-for="folder in childFolders"
                            :key="folder.id"
                            type="button"
                            class="folder-row flex min-h-10 w-full cursor-pointer items-center
                                justify-center gap-3 rounded-lg border-0 bg-transparent p-3 text-left
                                text-sm text-content focus-visible:outline-2
                                focus-visible:-outline-offset-2 focus-visible:outline-accent
                                hover:enabled:bg-control-border disabled:cursor-not-allowed
                                disabled:opacity-40"
                            :disabled="isMoving || excludedFolders.has(folder.id)"
                            :title="
                                excludedFolders.has(folder.id)
                                    ? $msg(
                                          'A selected folder and its subfolders cannot be destinations.'
                                      )
                                    : folder.name
                            "
                            @click="navigate(folder.id)"
                        >
                            <Icon
                                name="solar:folder-bold"
                                class="folder-icon size-4.5 shrink-0 text-lg leading-[inherit]
                                    text-accent"
                            />
                            <span class="folder-name min-w-0 flex-1 truncate">
                                {{ folder.name }}
                            </span>
                            <Icon
                                class="size-4.5 shrink-0 text-lg leading-[inherit]"
                                name="solar:alt-arrow-right-linear"
                            />
                        </button>
                        <p
                            v-if="!childFolders.length"
                            class="list-message flex min-h-36 flex-col items-center justify-center px-4
                                py-0 text-center text-[0.8125rem] leading-normal text-heading-muted"
                        >
                            {{
                                search
                                    ? $msg('No matching folders.')
                                    : $msg(
                                          'No subfolders here. You can move your selection to this folder.'
                                      )
                            }}
                        </p>
                    </template>
                </div>
                <p
                    v-if="saveError"
                    class="form-error text-[0.8125rem] leading-normal wrap-anywhere text-danger"
                >
                    {{ $msg(saveError || '') }}
                </p>
                <div
                    class="modal-footer mt-3 flex flex-wrap items-center justify-between gap-3 border-t
                        border-t-control-border pt-4"
                >
                    <span class="destination-label max-w-56 truncate text-[0.8125rem] text-muted">
                        {{ $msg('To:') }} {{ destinationLabel }}
                    </span>
                    <div class="footer-actions ml-auto flex gap-2">
                        <button
                            class="move-button"
                            type="button"
                            :disabled="isMoving"
                            @click="close"
                        >
                            {{ $msg('Cancel') }}
                        </button>
                        <button
                            type="button"
                            class="primary inline-flex min-h-10 cursor-pointer items-center
                                justify-center gap-2 rounded-lg border border-primary bg-primary px-3
                                py-0 text-sm text-on-primary focus-visible:outline-2
                                focus-visible:-outline-offset-2 focus-visible:outline-accent
                                hover:enabled:bg-primary/85 disabled:cursor-not-allowed
                                disabled:opacity-40"
                            :disabled="!canMove"
                            @click="move"
                        >
                            <Icon name="solar:folder-path-connect-linear" />
                            {{ isMoving ? $msg('Moving...') : $msg('Move here') }}
                        </button>
                    </div>
                </div>
            </div>
        </dialog>
    </Teleport>
</template>

<script setup lang="ts">
import { modalBackdrop } from '~/utils/modalBackdrop'
import type { DestinationFolder, SelectionItem } from '~~/shared/schemas/selection'

const backdrop = modalBackdrop(() => {
    return close()
})

const props = defineProps<{
    open: boolean
    items: SelectionItem[]
    currentFolderId?: string | null
}>()

const emit = defineEmits<{
    close: []
    moved: []
    pending: [value: boolean]
}>()

const { moveItems, isMoving } = useItemActions()
const { openToast } = useToast()

const id = useId()
const dialog = ref<HTMLDialogElement | null>(null)
const searchInput = ref<HTMLInputElement | null>(null)

const folders = ref<DestinationFolder[]>([])
const destinationId = ref<string | null>(null)
const search = ref('')

const loading = ref(false)
const loadError = ref('')
const saveError = ref('')

let loadVersion = 0

const folderMap = computed(() => {
    const foldersById = new Map<string, DestinationFolder>()

    for (const folder of folders.value) {
        foldersById.set(folder.id, folder)
    }

    return foldersById
})

const excludedFolders = computed(() => {
    const selectedFolders = props.items.filter(item => {
        return item.type === 'folder'
    })
    const selectedFolderIds = new Set(
        selectedFolders.map(folder => {
            return folder.id
        })
    )
    const excludedFolderIds = new Set<string>()

    for (const folder of folders.value) {
        let ancestorId: string | null = folder.id
        const visitedFolderIds = new Set<string>()

        while (ancestorId && !visitedFolderIds.has(ancestorId)) {
            if (selectedFolderIds.has(ancestorId)) {
                excludedFolderIds.add(folder.id)

                break
            }

            visitedFolderIds.add(ancestorId)

            const ancestorFolder = folderMap.value.get(ancestorId)
            ancestorId = ancestorFolder?.parent_folder_id ?? null
        }
    }

    return excludedFolderIds
})

const childFolders = computed(() => {
    const searchTerm = search.value.trim().toLowerCase()

    return folders.value.filter(folder => {
        const isInDestination = folder.parent_folder_id === destinationId.value
        const matchesSearch = folder.name.toLowerCase().includes(searchTerm)

        return isInDestination && matchesSearch
    })
})

const destinationLabel = computed(() => {
    if (!destinationId.value) {
        return localize('My files')
    }

    const destinationFolder = folderMap.value.get(destinationId.value)

    return destinationFolder?.name ?? 'Folder'
})

const breadcrumbs = computed(() => {
    const path: DestinationFolder[] = []
    const visited = new Set<string>()
    let current = destinationId.value

    while (current && !visited.has(current)) {
        visited.add(current)

        const folder = folderMap.value.get(current)

        if (!folder) {
            break
        }

        path.unshift(folder)
        current = folder.parent_folder_id
    }

    return path
})

const canMove = computed(() => {
    if (props.items.length === 0 || loading.value || loadError.value || isMoving.value) {
        return false
    }

    const isCurrentFolder =
        props.currentFolderId !== undefined && destinationId.value === props.currentFolderId

    if (isCurrentFolder) {
        return false
    }

    if (!destinationId.value) {
        return true
    }

    const destinationExists = folderMap.value.has(destinationId.value)
    const destinationIsExcluded = excludedFolders.value.has(destinationId.value)

    return destinationExists && !destinationIsExcluded
})

const navigate = (folderId: string | null) => {
    if (isMoving.value || (folderId && excludedFolders.value.has(folderId))) {
        return
    }

    destinationId.value = folderId
    search.value = ''
    saveError.value = ''
}

const close = () => {
    if (!isMoving.value) {
        emit('close')
    }
}

const loadFolders = async () => {
    const version = ++loadVersion
    loading.value = true
    loadError.value = ''

    try {
        const result = await $fetch<{
            folders: DestinationFolder[]
        }>('/api/folders/tree')

        if (version === loadVersion) {
            folders.value = result.folders
        }
    } catch (error: any) {
        if (version === loadVersion) {
            loadError.value = resolveApiError(error, localize('Could not load folders.'))
        }
    } finally {
        if (version === loadVersion) {
            loading.value = false
        }
    }
}

watch(
    isMoving,
    value => {
        return emit('pending', value)
    },
    {
        flush: 'sync'
    }
)

watch(
    () => {
        return props.open
    },
    async open => {
        if (!open) {
            loadVersion++
            dialog.value?.close()

            return
        }

        destinationId.value = props.currentFolderId ?? null
        search.value = ''
        saveError.value = ''

        await nextTick()

        if (!props.open || !dialog.value?.isConnected) {
            return
        }

        if (!dialog.value.open) {
            dialog.value.showModal()
        }

        searchInput.value?.focus()
        await loadFolders()
    },
    {
        immediate: true,
        flush: 'post'
    }
)

const move = async () => {
    if (!canMove.value) {
        return
    }

    saveError.value = ''

    try {
        const result = await moveItems([...props.items], destinationId.value)

        if (!result) {
            return
        }

        openToast(
            result.movedCount
                ? localize('Selection moved successfully.')
                : localize('The items are already in this folder.'),
            'success',
            {
                notification: result.movedCount
                    ? {
                          get title() {
                              return localize('Items moved')
                          },
                          category: 'library',
                          href: '/folders'
                      }
                    : false
            }
        )
        emit('moved')
        emit('close')
    } catch (error: any) {
        saveError.value = resolveApiError(error, localize('Could not move the selected items.'))
    }
}
</script>

<style scoped>
@reference "~/assets/css/tailwind.css";

@layer components {
    .move-breadcrumb {
        @apply inline-flex min-h-8 items-center justify-center gap-2 px-2 py-0;
        @apply shrink-0 cursor-pointer rounded-lg border-0 bg-transparent text-sm text-accent;
        @apply max-w-56 hover:enabled:bg-control-border disabled:cursor-not-allowed disabled:opacity-40;
        @apply focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent;
        @apply truncate;
    }

    .move-button {
        @apply inline-flex min-h-10 items-center justify-center gap-2 px-3 py-0;
        @apply cursor-pointer rounded-lg border border-control-border bg-raised text-sm text-content;
        @apply hover:enabled:bg-control-border disabled:cursor-not-allowed disabled:opacity-40;
        @apply focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent;
    }
}
</style>
