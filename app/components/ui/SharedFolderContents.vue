<template>
    <div class="shared-folder flex min-h-0 min-w-0 flex-1 flex-col">
        <div class="folder-heading flex min-w-0 flex-wrap items-center justify-between gap-3 p-5">
            <div class="folder-path flex min-w-0 flex-wrap items-center gap-3">
                <button
                    v-if="history.length"
                    type="button"
                    class="folder-button cursor-pointer rounded-md border border-control-border
                        bg-control px-3 py-2.5 text-sm leading-[inherit] text-content no-underline
                        hover:brightness-110"
                    @click="goBack"
                >
                    {{ $msg('Back') }}
                </button>
                <Icon
                    class="text-accent"
                    name="solar:folder-bold"
                />
                <h1 class="m-0 text-[1.1rem] wrap-anywhere">
                    {{ contents?.name ?? rootName }}
                </h1>
            </div>
            <a
                class="folder-button primary cursor-pointer rounded-md border border-primary bg-primary
                    px-3 py-2.5 text-sm leading-[inherit] text-on-primary no-underline
                    hover:brightness-110"
                :href="resourceUrl('download', currentFolder)"
            >
                {{ $msg('Download Folder') }}
            </a>
        </div>
        <div
            v-if="error"
            class="folder-error p-5 text-muted"
        >
            {{ $msg('Folder contents could not be loaded.') }}
            <button
                type="button"
                class="folder-button cursor-pointer rounded-md border border-control-border bg-control
                    px-3 py-2.5 text-sm leading-[inherit] text-content no-underline
                    hover:brightness-110"
                @click="refresh()"
            >
                {{ $msg('Try again') }}
            </button>
        </div>
        <FolderBrowser
            v-else
            :key="currentId"
            :items="contents?.items ?? []"
            :pending="pending"
            :preview-url="
                item => {
                    return resourceUrl('preview', item)
                }
            "
            read-only
            @open="openItem"
        />
        <Transition name="preview">
            <div
                v-if="selected"
                class="preview-overlay fixed inset-3 z-1100 flex flex-col overflow-hidden rounded-xl
                    border border-divider bg-canvas"
                @keydown.esc="selected = null"
                v-on="backdrop"
            >
                <div
                    class="preview-heading flex min-w-0 flex-wrap items-center justify-between gap-3 p-5"
                >
                    <h2 class="m-0 text-[1.1rem] wrap-anywhere">
                        {{ selected.name }}
                    </h2>
                    <div class="folder-path flex min-w-0 flex-wrap items-center gap-3">
                        <a
                            class="folder-button primary cursor-pointer rounded-md border border-primary
                                bg-primary px-3 py-2.5 text-sm leading-[inherit] text-on-primary
                                no-underline hover:brightness-110"
                            :href="resourceUrl('download', selected)"
                        >
                            {{ $msg('Download') }}
                        </a>
                        <button
                            ref="closeButton"
                            type="button"
                            class="folder-button cursor-pointer rounded-md border border-control-border
                                bg-control px-3 py-2.5 text-sm leading-[inherit] text-content
                                no-underline hover:brightness-110"
                            @click="selected = null"
                        >
                            {{ $msg('Close preview') }}
                        </button>
                    </div>
                </div>
                <p
                    v-if="previewError"
                    class="folder-error p-5 text-muted"
                >
                    {{ previewError }}
                </p>
                <img
                    class="min-h-0 w-full flex-1 border-0 object-contain"
                    v-else-if="selected.mime_type?.startsWith('image/')"
                    :src="resourceUrl('preview', selected)"
                    :alt="selected.name"
                    @error="previewError = 'Preview could not be loaded.'"
                />
                <video
                    class="min-h-0 w-full flex-1 border-0 object-contain"
                    v-else-if="selected.mime_type?.startsWith('video/')"
                    :src="resourceUrl('preview', selected)"
                    controls
                    playsinline
                    preload="metadata"
                    @error="previewError = 'Preview could not be loaded.'"
                />
                <iframe
                    class="min-h-0 w-full flex-1 border-0 object-contain"
                    v-else-if="selected.mime_type === 'application/pdf'"
                    :src="resourceUrl('preview', selected)"
                    :title="selected.name"
                />
                <div
                    v-else-if="selected.type === 'note'"
                    class="min-h-0 flex-1 overflow-auto p-5"
                >
                    <p
                        v-if="loadingText"
                        role="status"
                        class="text-sm text-muted"
                    >
                        {{ $msg('Loading preview…') }}
                    </p>
                    <MarkdownContent
                        v-else
                        :content="textContent"
                    />
                </div>
                <pre
                    class="m-0 min-h-0 w-full flex-1 overflow-auto border-0 object-contain p-5
                        wrap-anywhere whitespace-pre-wrap"
                    v-else-if="selected.mime_type?.startsWith('text/')"
                    >{{ loadingText ? $msg('Loading preview...') : textContent }}</pre
                >
                <p
                    v-else
                    class="folder-error p-5 text-muted"
                >
                    {{
                        $msg(
                            'Preview is not available for this file type. Use Download to save it.'
                        )
                    }}
                </p>
            </div>
        </Transition>
    </div>
</template>

<script setup lang="ts">
import { modalBackdrop } from '~/utils/modalBackdrop'
import type { LibraryItem } from '~~/shared/types/library'

const backdrop = modalBackdrop(() => {
    selected.value = null
})

const props = defineProps<{
    token: string
    rootId: string
    rootName: string
}>()
const emit = defineEmits<{
    accessError: []
}>()
const currentId = ref(props.rootId)
const history = ref<string[]>([])

const currentFolder = computed<LibraryItem>(() => {
    return {
        id: currentId.value,
        type: 'folder',
        name: contents.value?.name ?? props.rootName,
        size: '0',
        created_at: null,
        updated_at: null
    }
})

const resourceUrl = (
    action: 'contents' | 'preview' | 'download',
    item: Pick<LibraryItem, 'id' | 'type'>
) => {
    return `/api/shared/${encodeURIComponent(props.token)}/${action}?itemId=${encodeURIComponent(item.id)}&itemType=${item.type}`
}

const contentsUrl = computed(() => {
    return resourceUrl('contents', {
        id: currentId.value,
        type: 'folder'
    })
})

const {
    data: contents,
    pending,
    error,
    refresh
} = await useFetch<{
    id: string
    name: string
    items: LibraryItem[]
}>(contentsUrl)

const selected = ref<LibraryItem | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)
const previewError = ref('')
const textContent = ref('')
const loadingText = ref(false)

watch(error, value => {
    if (value && [401, 403, 404, 410].includes(value.statusCode ?? 0)) {
        emit('accessError')
    }
})

const goBack = () => {
    const previous = history.value.pop()

    if (previous) {
        currentId.value = previous
    }
}

const openItem = async (item: LibraryItem) => {
    if (item.type === 'folder') {
        history.value.push(currentId.value)
        currentId.value = item.id

        return
    }

    selected.value = item
    previewError.value = ''
    textContent.value = ''
    loadingText.value = false
    await nextTick()
    closeButton.value?.focus()

    if (item.type === 'note' || item.mime_type?.startsWith('text/')) {
        loadingText.value = true

        try {
            const text = await $fetch<string>(resourceUrl('preview', item), {
                responseType: 'text'
            })

            if (selected.value?.id === item.id) {
                textContent.value = text
            }
        } catch (failure: any) {
            if (selected.value?.id === item.id) {
                previewError.value = localize('Preview could not be loaded.')
            }

            if ([401, 403, 410].includes(failure.statusCode)) {
                emit('accessError')
            }
        } finally {
            if (selected.value?.id === item.id) {
                loadingText.value = false
            }
        }
    }
}
</script>
