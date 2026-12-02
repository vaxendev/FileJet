<template>
    <div
        v-if="file"
        class="file-page grid size-full min-h-0 min-w-0 grid-cols-[minmax(0,_1fr)_27rem] gap-4
            max-preview:h-auto max-preview:min-h-full max-preview:grid-cols-1
            details-middle:grid-cols-[minmax(0,_1fr)_22rem] details-middle:gap-3"
    >
        <DetailsMobileBar
            :title="displayFileName"
            item-type="file"
            :is-favorite="isFileFavorite(file.id)"
            :busy="isDeleting || isSavingRename || isDownloading || isUpdatingFavorite"
            :inert="mobilePanelOpen"
            @back="goBack"
            @select="selectMobileTab"
            @download="handleDownload(file.id)"
            @favorite="handleFavorite(file)"
            @delete="handleDelete(file.id)"
            @scan="scanFromMenu"
        />
        <section
            :inert="mobilePanelOpen"
            class="file-workspace flex min-h-0 min-w-0 flex-col gap-3"
        >
            <div
                class="preview-card flex min-h-0 flex-1 overflow-hidden rounded-3xl border
                    border-divider bg-surface max-preview:h-144 max-preview:flex-none max-phone:h-96"
            >
                <div
                    class="preview-content flex min-h-0 min-w-0 flex-1 items-center justify-center
                        overflow-auto p-5 max-phone:p-3 text-preview:block
                        text-preview:overscroll-contain"
                    :class="{ 'text-preview': isText && !previewError }"
                >
                    <div
                        v-if="
                            scanState &&
                            ['infected', 'error', 'scanning'].includes(scanState.status)
                        "
                        class="preview-message flex max-w-96 flex-col items-center gap-3 text-center
                            text-sm text-content"
                    >
                        <Icon
                            name="solar:shield-check-linear"
                            size="3rem"
                            :class="scanState.status === 'infected' ? 'text-danger' : 'text-accent'"
                        />
                        <strong>
                            {{
                                scanDescription
                            }}
                        </strong>
                        <p
                            v-if="scanState.message"
                            class="text-xs leading-5 text-muted"
                        >
                            {{ scanState.message }}
                        </p>
                        <button
                            type="button"
                            class="inbox-button"
                            @click="showVirusProtection"
                        >
                            {{ $msg('Virus protection') }}
                        </button>
                    </div>
                    <div
                        v-else-if="previewError"
                        class="preview-message flex max-w-96 flex-col items-center gap-3 text-center
                            text-[0.8125rem] leading-normal text-muted"
                    >
                        <Icon
                            class="text-accent"
                            name="solar:document-linear"
                            size="3rem"
                        />
                        <p class="m-0 text-sm leading-[inherit] text-content">
                            {{ previewError }}
                        </p>
                        <span>
                            {{ $msg('Use the Download button to download this file.') }}
                        </span>
                    </div>
                    <ImageViewer
                        class="rounded-md"
                        v-else-if="isImage"
                        :src="previewUrl"
                        :alt="displayFileName"
                        :editable="canEditImage"
                        :previous="galleryIndex > 0"
                        :next="galleryIndex >= 0 && galleryIndex < galleryImages.length - 1"
                        :position="
                            galleryImages.length > 1
                                ? `${galleryIndex + 1} / ${galleryImages.length}`
                                : undefined
                        "
                        @edit="imageEditorOpen = true"
                        @navigate="navigateImage"
                        @load="captureImageMetadata"
                        @error="handlePreviewError"
                    />
                    <pre
                        class="m-0 font-mono text-[0.85rem] leading-[1.7] wrap-anywhere
                            whitespace-pre-wrap text-content"
                        v-else-if="isText"
                        >{{ textContent }}</pre
                    >
                    <iframe
                        class="block size-full min-h-0 rounded-md border-0 object-contain"
                        v-else-if="isPdf"
                        :src="previewUrl"
                        :title="$msg('PDF preview')"
                    />
                    <video
                        class="block size-full min-h-0 rounded-md border-0 bg-black object-contain"
                        v-else-if="isVideo"
                        ref="videoPreview"
                        :src="previewUrl"
                        controls
                        :muted="false"
                        playsinline
                        preload="metadata"
                        @loadedmetadata="captureVideoMetadata"
                        @error="handlePreviewError"
                    />
                    <div
                        v-else
                        class="preview-message flex max-w-96 flex-col items-center gap-3 text-center
                            text-[0.8125rem] leading-normal text-muted"
                    >
                        <Icon
                            class="text-accent"
                            :name="getFileIcon(file.mime_type, file.original_name)"
                            size="3.75rem"
                        />
                        <p class="m-0 text-sm leading-[inherit] text-content">
                            {{ $msg('Preview is not available for this file type.') }}
                        </p>
                        <span>
                            {{ $msg('Use the Download button to download this file.') }}
                        </span>
                    </div>
                </div>
            </div>
        </section>
        <DetailsActionPanel
            v-model="mobilePanelOpen"
            :title="displayFileName"
            class="file-panel flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto overscroll-contain
                max-preview:overflow-visible"
        >
            <section
                class="file-information flex min-w-0 flex-none flex-col gap-3 rounded-xl border
                    border-divider bg-surface p-3.5 max-preview:flex-none max-phone:p-3"
            >
                <div class="file-heading flex items-start gap-3">
                    <div class="file-heading-text min-w-0 flex-1">
                        <h1
                            class="m-0 text-xl leading-[1.35] font-semibold wrap-anywhere
                                text-foreground"
                            id="file-detail-title"
                        >
                            {{ displayFileName }}
                        </h1>
                        <p
                            class="file-summary m-0 mt-1.5 flex flex-wrap items-center gap-1.5
                                text-[0.8125rem] leading-normal text-muted"
                        >
                            <span>
                                {{ formatFileSize(file.size) }}
                            </span>
                            <template v-if="file.created_at">
                                <span>
                                    ·
                                </span>
                                <span>
                                    {{ formatDateTime(file.created_at) }}
                                </span>
                            </template>
                        </p>
                    </div>
                    <button
                        type="button"
                        class="close-details grid size-7 shrink-0 cursor-pointer place-items-center
                            border-0 bg-transparent p-0 text-content hover:bg-divider
                            hover:text-foreground focus-visible:outline-2
                            focus-visible:outline-offset-2 focus-visible:outline-accent"
                        :title="$msg('Back to {p0}', { p0: returnPage.name })"
                        @click="goBack"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            width="20"
                            height="20"
                            fill="none"
                        >
                            <path
                                d="m6 6 12 12M18 6 6 18"
                                stroke="currentColor"
                                stroke-width="1.5"
                                stroke-linecap="round"
                            />
                        </svg>
                    </button>
                </div>
                <div
                    class="file-actions grid grid-cols-[minmax(0,_1fr)_repeat(3,_3.25rem)] gap-3
                        max-phone:grid-cols-3 max-phone:gap-2 details-middle:gap-2"
                >
                    <button
                        type="button"
                        class="action-button download-button inline-flex min-h-11 min-w-0 cursor-pointer
                            items-center justify-center gap-2 rounded-md border border-primary
                            bg-primary px-3.5 py-2 text-sm leading-normal font-medium text-on-primary
                            transition-colors duration-200 focus-visible:outline-2
                            focus-visible:outline-offset-2 focus-visible:outline-accent
                            hover:enabled:border-primary hover:enabled:bg-primary/85
                            hover:enabled:text-on-primary disabled:cursor-not-allowed
                            disabled:opacity-60 max-phone:col-span-full max-phone:pr-2 max-phone:pl-2
                            busy:cursor-wait"
                        :class="{ 'is-busy': isDownloading }"
                        :disabled="isDownloading || isDeleting || isSavingRename"
                        @click="handleDownload(file.id)"
                    >
                        <Icon
                            name="solar:download-linear"
                            size="1.25rem"
                        />
                        {{ isDownloading ? $msg('Downloading...') : $msg('Download') }}
                    </button>
                    <button
                        type="button"
                        class="action-button icon-action inline-flex min-h-11 w-13 min-w-0
                            cursor-pointer items-center justify-center gap-2 rounded-md border
                            border-control-border bg-control p-0 text-sm leading-normal font-medium
                            text-content transition-colors duration-200 focus-visible:outline-2
                            focus-visible:outline-offset-2 focus-visible:outline-accent
                            hover:enabled:border-hover-border hover:enabled:bg-divider
                            hover:enabled:text-foreground disabled:cursor-not-allowed
                            disabled:opacity-60 max-phone:w-full max-phone:pr-2 max-phone:pl-2
                            favorite:text-accent busy:cursor-wait"
                        :class="
                            {
                                'is-favorite': isFileFavorite(file.id),
                                'is-busy': isUpdatingFavorite
                            }
                        "
                        :disabled="isUpdatingFavorite || isDeleting || isSavingRename"
                        :title="
                            isFileFavorite(file.id)
                                ? $msg('Remove from favorites')
                                : $msg('Add to favorites')
                        "
                        @click="handleFavorite(file)"
                    >
                        <Icon
                            :name="
                                isFileFavorite(file.id)
                                    ? 'solar:star-bold'
                                    : 'solar:star-linear'
                            "
                            size="1.25rem"
                        />
                    </button>
                    <button
                        type="button"
                        class="action-button icon-action inline-flex min-h-11 w-13 min-w-0
                            cursor-pointer items-center justify-center gap-2 rounded-md border
                            border-control-border bg-control p-0 text-sm leading-normal font-medium
                            text-content transition-colors duration-200 focus-visible:outline-2
                            focus-visible:outline-offset-2 focus-visible:outline-accent
                            hover:enabled:border-hover-border hover:enabled:bg-divider
                            hover:enabled:text-foreground disabled:cursor-not-allowed
                            disabled:opacity-60 max-phone:w-full max-phone:pr-2 max-phone:pl-2"
                        :disabled="isDeleting || isSavingRename"
                        :title="$msg('Rename')"
                        @click="startRename"
                    >
                        <Icon
                            name="solar:pen-linear"
                            size="1.25rem"
                        />
                    </button>
                    <button
                        type="button"
                        class="action-button icon-action delete-button inline-flex min-h-11 w-13 min-w-0
                            cursor-pointer items-center justify-center gap-2 rounded-md border
                            border-danger-border bg-danger-surface p-0 text-sm leading-normal
                            font-medium text-danger transition-colors duration-200
                            focus-visible:outline-2 focus-visible:outline-offset-2
                            focus-visible:outline-accent hover:enabled:border-danger-border
                            hover:enabled:bg-danger-surface hover:enabled:text-danger-hover
                            disabled:cursor-not-allowed disabled:opacity-60 max-phone:w-full
                            max-phone:pr-2 max-phone:pl-2 busy:cursor-wait"
                        :class="{ 'is-busy': isDeleting }"
                        :disabled="isDeleting || isSavingRename"
                        :title="$msg('Delete file')"
                        @click="handleDelete(file.id)"
                    >
                        <Icon
                            name="solar:trash-bin-trash-linear"
                            size="1.25rem"
                        />
                    </button>
                </div>
                <div
                    class="detail-tabs grid grid-cols-3 gap-1 rounded-md border border-divider bg-input
                        p-1"
                    @keydown="handleTabKeydown"
                >
                    <button
                        class="detail-tab"
                        id="file-details-tab"
                        type="button"
                        :tabindex="activeTab === 'details' ? 0 : -1"
                        :disabled="isSavingRename"
                        :class="{ active: activeTab === 'details' }"
                        @click="selectTab('details')"
                    >
                        {{ $msg('Details') }}
                    </button>
                    <button
                        class="detail-tab"
                        id="file-edit-tab"
                        type="button"
                        :tabindex="activeTab === 'edit' ? 0 : -1"
                        :disabled="isSavingRename"
                        :class="{ active: activeTab === 'edit' }"
                        @click="selectTab('edit')"
                    >
                        {{ $msg('Edit') }}
                    </button>
                    <button
                        class="detail-tab"
                        id="file-share-tab"
                        type="button"
                        :tabindex="activeTab === 'share' ? 0 : -1"
                        :disabled="isSavingRename"
                        :class="{ active: activeTab === 'share' }"
                        @click="selectTab('share')"
                    >
                        {{ $msg('Share') }}
                    </button>
                </div>
                <div
                    v-show="activeTab === 'details'"
                    id="file-details-panel"
                    tabindex="0"
                    class="tab-panel min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-accent"
                >
                    <dl class="file-metadata m-0 overflow-hidden rounded-md border border-divider">
                        <div
                            v-for="row in metadataRows"
                            :key="row.label"
                            class="metadata-row grid grid-cols-[minmax(0,_3fr)_minmax(0,_2fr)]
                                items-start gap-3 border-b border-b-divider px-3.5 py-2
                                text-[0.8125rem] leading-normal last:border-b-0 max-phone:gap-2
                                max-phone:px-2.5 max-phone:py-2"
                        >
                            <dt class="text-muted">
                                {{ row.label }}
                            </dt>
                            <dd class="m-0 min-w-0 wrap-anywhere text-content">
                                {{ row.value }}
                            </dd>
                        </div>
                    </dl>
                </div>
                <div
                    v-show="activeTab === 'edit'"
                    id="file-edit-panel"
                    tabindex="0"
                    class="tab-panel edit-panel min-w-0 focus-visible:outline-2
                        focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                    <form
                        class="rename-form flex flex-col gap-4"
                        @submit.prevent="saveRename"
                    >
                        <div class="rename-field flex flex-col gap-2">
                            <label
                                class="text-sm leading-[inherit] font-medium text-foreground"
                                for="file-rename-input"
                            >
                                {{ $msg('Filename') }}
                            </label>
                            <p class="m-0 text-[0.8125rem] leading-normal text-muted">
                                {{
                                    $msg(
                                        'Update the filename. The existing extension is preserved automatically.'
                                    )
                                }}
                            </p>
                            <div
                                class="rename-input-group flex min-w-0 items-stretch overflow-hidden
                                    rounded-md border border-control-border
                                    focus-within:border-accent"
                            >
                                <input
                                    id="file-rename-input"
                                    ref="nameInput"
                                    v-model="editingFileName"
                                    type="text"
                                    class="name-input min-h-11 w-full min-w-0 flex-1 rounded-md border-0
                                        bg-control px-3 py-2.5 text-sm leading-normal text-foreground
                                        outline-none focus:border-accent is-invalid:border-danger"
                                    :class="{ invalid: Boolean(renameError) }"
                                    maxlength="255"
                                    required
                                    autocomplete="off"
                                    :disabled="isSavingRename || isDeleting"
                                    @input="renameError = ''"
                                    @keydown.esc.prevent="cancelRename"
                                />
                                <span
                                    class="rename-extension flex max-w-[35%] shrink-0 items-center
                                        overflow-hidden border-l border-l-control-border bg-input
                                        px-2.5 py-0 text-[0.8125rem] whitespace-nowrap text-muted"
                                >
                                    {{ originalExtension || $msg('No extension') }}
                                </span>
                            </div>
                            <p
                                v-if="renameError"
                                id="file-rename-error"
                                class="rename-error m-0 text-[0.8125rem] leading-normal text-danger"
                            >
                                {{ renameError }}
                            </p>
                        </div>
                        <div class="edit-actions flex flex-wrap justify-end gap-2">
                            <button
                                type="button"
                                class="action-button inline-flex min-h-11 min-w-0 cursor-pointer
                                    items-center justify-center gap-2 rounded-md border
                                    border-control-border bg-control px-3.5 py-2 text-sm
                                    leading-normal font-medium text-content transition-colors
                                    duration-200 focus-visible:outline-2
                                    focus-visible:outline-offset-2 focus-visible:outline-accent
                                    hover:enabled:border-hover-border hover:enabled:bg-divider
                                    hover:enabled:text-foreground disabled:cursor-not-allowed
                                    disabled:opacity-60 max-phone:pr-2 max-phone:pl-2"
                                :disabled="isSavingRename"
                                @click="cancelRename"
                            >
                                {{ $msg('Cancel') }}
                            </button>
                            <button
                                type="submit"
                                class="action-button download-button inline-flex min-h-11 min-w-0
                                    cursor-pointer items-center justify-center gap-2 rounded-md
                                    border border-primary bg-primary px-3.5 py-2 text-sm
                                    leading-normal font-medium text-on-primary transition-colors
                                    duration-200 focus-visible:outline-2
                                    focus-visible:outline-offset-2 focus-visible:outline-accent
                                    hover:enabled:border-primary hover:enabled:bg-primary/85
                                    hover:enabled:text-on-primary disabled:cursor-not-allowed
                                    disabled:opacity-60 max-phone:pr-2 max-phone:pl-2
                                    busy:cursor-wait"
                                :class="{ 'is-busy': isSavingRename }"
                                :disabled="!canSaveRename || isDeleting"
                            >
                                {{ isSavingRename ? $msg('Saving...') : $msg('Save') }}
                            </button>
                        </div>
                    </form>
                    <div
                        v-if="canCopy"
                        class="copy-content mt-4 border-t border-t-divider pt-4"
                    >
                        <button
                            type="button"
                            class="action-button inline-flex min-h-11 min-w-0 cursor-pointer
                                items-center justify-center gap-2 rounded-md border
                                border-control-border bg-control px-3.5 py-2 text-sm leading-normal
                                font-medium text-content transition-colors duration-200
                                focus-visible:outline-2 focus-visible:outline-offset-2
                                focus-visible:outline-accent hover:enabled:border-hover-border
                                hover:enabled:bg-divider hover:enabled:text-foreground
                                disabled:cursor-not-allowed disabled:opacity-60 max-phone:pr-2
                                max-phone:pl-2 busy:cursor-wait"
                            :class="{ 'is-busy': isCopying }"
                            :disabled="isCopying || isDeleting || isSavingRename"
                            @click="handleCopy"
                        >
                            <Icon name="solar:copy-linear" />
                            {{ isCopying ? $msg('Copying...') : $msg('Copy content') }}
                        </button>
                    </div>
                </div>
                <ItemTagsEditor
                    v-show="activeTab === 'edit'"
                    embedded
                    :item-id="file.id"
                    item-type="file"
                    :tags="file.tags"
                    @changed="file.tags = $event"
                />
                <div
                    v-show="activeTab === 'share'"
                    id="file-share-panel"
                    tabindex="0"
                    class="tab-panel min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-accent"
                >
                    <ShareBox
                        :item-id="file.id"
                        item-type="file"
                        :initial-state="shareStatus"
                        embedded
                        @changed="handleShareChanged"
                    />
                </div>
            </section>
            <FileScanPanel
                ref="scanPanel"
                :file-id="file.id"
                :revision="file.revision"
                @status="scanStatusChanged"
                @changed="scanCompleted"
            />
            <FileVersionHistory
                v-show="activeTab !== 'share'"
                :file-id="file.id"
                :revision="file.revision"
                :name="displayFileName"
                @changed="versionChanged"
            />
        </DetailsActionPanel>
        <ImageEditDialog
            v-if="imageEditorOpen"
            :src="previewUrl"
            :name="displayFileName"
            :file-id="file.id"
            :revision="file.revision"
            :mime-type="file.mime_type"
            @close="imageEditorOpen = false"
            @saved="imageSaved"
        />
    </div>
    <div
        v-else
        class="file-empty-state rounded-xl border border-divider bg-surface p-6 text-content"
    >
        <h1 class="m-0 text-xl leading-[inherit] text-foreground">
            {{ $msg('Unable to load file') }}
        </h1>
        <p class="text-sm leading-normal">
            {{ $msg('The file could not be found or accessed.') }}
        </p>
        <div class="edit-actions flex flex-wrap justify-end gap-2">
            <button
                type="button"
                class="action-button inline-flex min-h-11 min-w-0 cursor-pointer items-center
                    justify-center gap-2 rounded-md border border-control-border bg-control px-3.5
                    py-2 text-sm leading-normal font-medium text-content transition-colors
                    duration-200 hover:enabled:border-hover-border hover:enabled:bg-divider
                    hover:enabled:text-foreground disabled:cursor-not-allowed disabled:opacity-60
                    max-phone:pr-2 max-phone:pl-2"
                @click="goBack"
            >
                {{ $msg('Back to') }}
                {{ returnPage.name }}
            </button>
            <button
                type="button"
                class="action-button download-button inline-flex min-h-11 min-w-0 cursor-pointer
                    items-center justify-center gap-2 rounded-md border border-primary bg-primary
                    px-3.5 py-2 text-sm leading-normal font-medium text-on-primary transition-colors
                    duration-200 hover:enabled:border-primary hover:enabled:bg-primary/85
                    hover:enabled:text-on-primary disabled:cursor-not-allowed disabled:opacity-60
                    max-phone:pr-2 max-phone:pl-2"
                @click="refresh()"
            >
                {{ $msg('Try again') }}
            </button>
        </div>
    </div>
</template>

<script setup lang="ts">
import { canCopyFile, getFileIcon, getFileType, formatFileSize, formatFileTime } from '~/utils/file'
import { getFileReturnPage } from '~/utils/fileNavigation'
import { emptyShareState, type ShareState } from '~~/shared/types/share'
import type { FileTechnicalMetadata } from '~~/shared/types/fileMetadata'
import { editableImageType } from '~/utils/imageEdit'
import type { FileScanState } from '~~/shared/types/fileScan'

definePageMeta({
    middleware: ['auth', 'file-origin'],
    layout: 'user',
    key: route => {
        return route.path
    }
})

interface FileData {
    tags?: string[]
    id: string
    revision: number
    user_id: string
    folder_id: string | null
    name: string
    original_name: string
    mime_type: string | null
    size: string
    technical_metadata?: FileTechnicalMetadata
    folders?: {
        id: string
        name: string
    } | null
    share?: ShareState
    storage_key: string
    created_at: string | null
    updated_at: string | null
}

type DetailTab = 'details' | 'edit' | 'share'

const route = useRoute()
const router = useRouter()
const fileId = route.params.id as string

const returnPage = computed(() => {
    return (
        getFileReturnPage(route.query.from) ?? {
            path: '/files',
            name: 'Files'
        }
    )
})

const { data: file, refresh } = await useFetch<FileData>(`/api/files/${encodeURIComponent(fileId)}`)
const { deleteFile, renameFile, downloadFile, copyFile, isDeleting } = useFileActions()
const { addFavorite, removeFavorite } = useFavoriteActions()
const { files, folders, favorites, fetchAll } = useUser()
const { openToast } = useToast()
const imageEditorOpen = ref(false)
const canEditImage = computed(() => {
    return !!file.value && !!editableImageType(file.value.original_name, file.value.mime_type)
})
const { data: gallery } = await useFetch<{
    files?: FileData[]
    items?: FileData[]
}>(
    file.value?.folder_id
        ? `/api/folders/${encodeURIComponent(file.value.folder_id)}`
        : '/api/files',
    {
        key: `image-gallery:${file.value?.folder_id ?? 'root'}`,
        immediate: file.value?.mime_type?.startsWith('image/') ?? false,
        lazy: true
    }
)
const galleryImages = computed(() => {
    return (gallery.value?.files ?? gallery.value?.items ?? [])
        .filter(item => {
            return item.mime_type?.startsWith('image/')
        })
        .sort((a, b) => {
            return (a.original_name || a.name).localeCompare(b.original_name || b.name, undefined, {
                numeric: true
            })
        })
})
const galleryIndex = computed(() => {
    return galleryImages.value.findIndex(item => {
        return item.id === fileId
    })
})
const navigateImage = (direction: -1 | 1) => {
    const image = galleryImages.value[galleryIndex.value + direction]
    if (image) {
        return router.replace({
            path: `/files/${image.id}`,
            query: route.query
        })
    }
}
const imageSaved = async () => {
    imageEditorOpen.value = false
    try {
        await versionChanged()
        openToast(localize('Image saved. The original is available in version history.'), 'success')
    } catch {
        openToast(
            localize(
                'Image saved, but the preview could not be refreshed. Reload to see the new version.'
            ),
            'error'
        )
    }
}

const shareStatus = ref<ShareState>(file.value?.share ?? emptyShareState())

const handleShareChanged = (state: ShareState) => {
    shareStatus.value = state

    if (file.value) {
        file.value.share = state
    }
}

const fileHeader = useFileHeader()

const displayFileName = computed(() => {
    return file.value?.original_name || file.value?.name || ''
})

watch(
    [displayFileName, returnPage],
    ([fileName, back]) => {
        if (file.value) {
            fileHeader.value = {
                fileId,
                fileName,
                returnName: back.name,
                returnPath: back.path
            }
        }
    },
    {
        immediate: true
    }
)

onBeforeUnmount(() => {
    if (fileHeader.value?.fileId === fileId) {
        fileHeader.value = null
    }
})

const originalExtension = computed(() => {
    const name = file.value?.original_name ?? ''

    return name.includes('.') ? `.${name.split('.').pop()}` : ''
})

const editableFileName = computed(() => {
    const name = displayFileName.value

    return originalExtension.value && name.length > originalExtension.value.length
        ? name.slice(0, -originalExtension.value.length)
        : name
})

const renameTargetName = computed(() => {
    const name = editingFileName.value.trim()
    const extension = originalExtension.value

    return extension &&
        name !== editableFileName.value &&
        name.toLowerCase().endsWith(extension.toLowerCase())
        ? name.slice(0, -extension.length).trim()
        : name
})

const activeTab = ref<DetailTab>('details')
const mobilePanelOpen = ref(false)
const scanPanel = ref<{
    scan: () => Promise<void>
    $el?: HTMLElement
} | null>(null)
const scanState = ref<FileScanState | null>(null)
const showVirusProtection = async () => {
    if (window.matchMedia('(max-width: 1100px)').matches) {
        mobilePanelOpen.value = true
    }
    await nextTick()
    scanPanel.value?.$el?.scrollIntoView({
        block: 'nearest'
    })
}
const scanStatusChanged = (state: FileScanState) => {
    const blocked =
        scanState.value && ['infected', 'error', 'scanning'].includes(scanState.value.status)
    scanState.value = state
    if (state.status === 'clean' && blocked) {
        previewError.value = ''
        if (isText.value) {
            void loadTextPreview()
        }
    }
}
const scanCompleted = async () => {
    await refresh()
    if (scanState.value?.status === 'clean') {
        previewError.value = ''
        await loadTextPreview()
    }
}
const scanFromMenu = async () => {
    activeTab.value = 'details'
    await showVirusProtection()
    scanPanel.value?.scan()
}
const selectMobileTab = async (tab: DetailTab) => {
    await selectTab(tab)
    mobilePanelOpen.value = true
}
watch(
    activeTab,
    (tab, previous) => {
        if (tab === 'details' && previous === 'edit') {
            mobilePanelOpen.value = false
        }
    },
    {
        flush: 'sync'
    }
)
const isRenaming = ref(false)
const editingFileName = ref(editableFileName.value)
const nameInput = ref<HTMLInputElement | null>(null)
const renameError = ref('')
const isSavingRename = ref(false)
const isCopying = ref(false)
const isDownloading = ref(false)
const isUpdatingFavorite = ref(false)

const canCopy = computed(() => {
    return canCopyFile(file.value?.mime_type, file.value?.original_name)
})

const canSaveRename = computed(() => {
    return (
        !isSavingRename.value &&
        !!renameTargetName.value &&
        renameTargetName.value !== editableFileName.value
    )
})

const goBack = () => {
    return router.push(returnPage.value.path)
}

const startRename = async () => {
    if (!file.value || isSavingRename.value || isDeleting.value) {
        return
    }

    if (!isRenaming.value) {
        editingFileName.value = editableFileName.value
        renameError.value = ''
        isRenaming.value = true
    }

    activeTab.value = 'edit'
    await nextTick()
    nameInput.value?.focus()
    nameInput.value?.select()
}

const selectTab = async (tab: DetailTab) => {
    if (isSavingRename.value) {
        return
    }

    if (tab === 'edit') {
        await startRename()
    } else {
        activeTab.value = tab
    }
}

const handleTabKeydown = async (event: KeyboardEvent) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || isSavingRename.value) {
        return
    }

    event.preventDefault()
    const tabs: DetailTab[] = ['details', 'edit', 'share']
    const current = tabs.indexOf(activeTab.value)

    let index
    if (event.key === 'Home') {
        index = 0
    } else if (event.key === 'End') {
        index = 2
    } else {
        index = (current + (event.key === 'ArrowRight' ? 1 : 2)) % 3
    }

    const tab = tabs[index]!
    await selectTab(tab)
    await nextTick()
    document.getElementById(`file-${tab}-tab`)?.focus()
}

const cancelRename = () => {
    if (isSavingRename.value) {
        return
    }

    editingFileName.value = editableFileName.value
    renameError.value = ''
    isRenaming.value = false
    activeTab.value = 'details'
}

const saveRename = async () => {
    if (!file.value || !isRenaming.value || isSavingRename.value || isDeleting.value) {
        return
    }

    const newName = renameTargetName.value

    if (!newName) {
        renameError.value = localize('Filename is required.')

        return
    }

    if (newName === editableFileName.value) {
        cancelRename()

        return
    }

    isSavingRename.value = true
    renameError.value = ''

    try {
        const response = await renameFile(file.value.id, newName)
        file.value = {
            ...file.value,
            ...response.file
        }
        const listedFile = files.value.find(item => {
            return item.id === response.file.id
        })

        if (listedFile) {
            Object.assign(listedFile, response.file)
        }

        editingFileName.value = editableFileName.value
        isRenaming.value = false
        activeTab.value = 'details'
        openToast(localize('File renamed successfully.'), 'success', {
            notification: {
                get title() {
                    return localize('File renamed')
                },
                category: 'library',
                href: '/files'
            }
        })
    } catch (err: any) {
        renameError.value = resolveApiError(err, localize('File could not be renamed.'))
        openToast(renameError.value, 'error')
    } finally {
        isSavingRename.value = false
    }
}

watch(editableFileName, name => {
    if (!isRenaming.value) {
        editingFileName.value = name
    }
})

const handleDownload = async (id: string) => {
    if (isDownloading.value) {
        return
    }

    isDownloading.value = true

    try {
        await downloadFile(id)
        openToast(localize('Download started.'), 'success')
    } catch (err: any) {
        openToast(resolveApiError(err, localize('File could not be downloaded.')), 'error')
    } finally {
        isDownloading.value = false
    }
}

const handleCopy = async () => {
    if (!file.value || !canCopy.value || isCopying.value) {
        return
    }

    isCopying.value = true

    try {
        await copyFile(file.value)
        openToast(localize('Copied to clipboard.'), 'success')
    } catch (err: any) {
        openToast(
            resolveApiError(err, localize('File could not be copied to the clipboard.')),
            'error'
        )
    } finally {
        isCopying.value = false
    }
}

const handleDelete = async (id: string) => {
    if (isDeleting.value || isSavingRename.value) {
        return
    }

    try {
        await deleteFile(id)
        await goBack()
    } catch (err: any) {
        openToast(resolveApiError(err, localize('File could not be deleted.')), 'error')
    }
}

const isFileFavorite = (id: string) => {
    return favorites.value.some(favorite => {
        return favorite.file_id === id
    })
}

const handleFavorite = async (item: FileData) => {
    if (isUpdatingFavorite.value) {
        return
    }

    isUpdatingFavorite.value = true

    try {
        if (isFileFavorite(item.id)) {
            await removeFavorite(item.id, 'file')
            openToast(localize('File removed from favorites.'), 'success')
        } else {
            await addFavorite(item.id, 'file')
            openToast(localize('File favorited successfully.'), 'success')
        }

        await fetchAll()
    } catch (err: any) {
        openToast(resolveApiError(err, localize('File could not be favorited.')), 'error')
    } finally {
        isUpdatingFavorite.value = false
    }
}

const previewUrl = computed(() => {
    return `/api/files/${encodeURIComponent(fileId)}/preview?revision=${file.value?.revision ?? 1}`
})

const isImage = computed(() => {
    return file.value?.mime_type?.startsWith('image/') ?? false
})

const isText = computed(() => {
    return file.value?.mime_type?.startsWith('text/') ?? false
})

const isVideo = computed(() => {
    return file.value?.mime_type?.startsWith('video/') ?? false
})

const isPdf = computed(() => {
    return file.value?.mime_type === 'application/pdf'
})

const fileExtension = computed(() => {
    const name = file.value?.original_name ?? ''
    const dot = name.lastIndexOf('.')

    return dot > 0 && dot < name.length - 1 ? getFileType(name) : ''
})

const textContent = ref('')
const previewError = ref('')
const videoPreview = ref<HTMLVideoElement | null>(null)
const mediaDimensions = ref<{
    width: number
    height: number
} | null>(null)
const mediaDuration = ref<number | null>(null)

const handlePreviewError = () => {
    mediaDimensions.value = null
    mediaDuration.value = null
    previewError.value = localize('File preview could not be loaded.')
}

const captureImageMetadata = (event?: Event) => {
    const image = event?.target as HTMLImageElement | null

    if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
        mediaDimensions.value = {
            width: image.naturalWidth,
            height: image.naturalHeight
        }
    }
}

const captureVideoMetadata = (event?: Event) => {
    const video = (event?.target as HTMLVideoElement | null) ?? videoPreview.value

    if (!video) {
        return
    }

    if (video.videoWidth > 0 && video.videoHeight > 0) {
        mediaDimensions.value = {
            width: video.videoWidth,
            height: video.videoHeight
        }
    }

    mediaDuration.value =
        Number.isFinite(video.duration) && video.duration >= 0 ? video.duration : null
}

onMounted(() => {
    if ((videoPreview.value?.readyState ?? 0) >= 1) {
        captureVideoMetadata()
    }
})

const formatDateTime = (date: string) => {
    if (!Number.isFinite(new Date(date).getTime())) {
        return ''
    }

    return `${formatFileTime(date)} ${new Date(date).toLocaleTimeString(currentLocaleTag(), {
        hour: '2-digit',
        minute: '2-digit'
    })}`
}

const metadataRows = computed(() => {
    if (!file.value) {
        return []
    }

    const item = file.value
    const technical = item.technical_metadata ?? {}

    const dimensions =
        mediaDimensions.value ??
        (technical.width && technical.height
            ? {
                  width: technical.width,
                  height: technical.height
              }
            : null)

    const duration = mediaDuration.value ?? technical.duration
    const rows: {
        label: string
        value: string
    }[] = []

    const add = (label: string, value: string | number | null | undefined) => {
        return rows.push({
            label,
            value:
                value === null || value === undefined || value === ''
                    ? 'Unavailable'
                    : String(value)
        })
    }

    add(localize('Full filename'), displayFileName.value)
    add('Extension', fileExtension.value || 'None')
    add(localize('MIME type'), item.mime_type)
    add('Size', formatFileSize(item.size))
    add('Created', item.created_at ? formatDateTime(item.created_at) : null)
    add('Modified', item.updated_at ? formatDateTime(item.updated_at) : null)
    add(
        'Folder',
        item.folder_id
            ? (item.folders?.name ??
                  folders.value.find(folder => {
                      return folder.id === item.folder_id
                  })?.name ??
                  item.folder_id)
            : 'None'
    )
    add(
        localize('Favorite status'),
        isFileFavorite(item.id) ? 'Favorited' : localize('Not favorited')
    )
    let sharingStatusLabel
    if (!shareStatus.value.url) {
        sharingStatusLabel = localize('Not shared')
    } else if (shareStatus.value.isExpired) {
        sharingStatusLabel = localize('Expired')
    } else {
        sharingStatusLabel = localize('Active')
    }
    add(localize('Sharing status'), sharingStatusLabel)
    add(
        localize('Password protection'),
        shareStatus.value.hasPassword ? localize('Enabled') : localize('Disabled')
    )
    add(
        localize('Link expiration'),
        shareStatus.value.expiresAt ? formatDateTime(shareStatus.value.expiresAt) : 'Never'
    )

    if (isVideo.value) {
        add('Resolution', dimensions ? `${dimensions.width} × ${dimensions.height}` : null)
        add(
            'Duration',
            duration !== undefined && duration !== null
                ? `${Math.floor(duration / 60)}:${String(Math.floor(duration % 60)).padStart(2, '0')}`
                : null
        )
        add(
            'FPS',
            technical.fps
                ? localize('{p0} fps', {
                      p0: Number(technical.fps.toFixed(3))
                  })
                : null
        )
    }

    if (isImage.value) {
        add('Width', dimensions?.width)
        add('Height', dimensions?.height)
        add(localize('Image format'), technical.format || fileExtension.value)
    }

    if (item.mime_type?.startsWith('audio/')) {
        add(
            'Duration',
            technical.duration !== undefined
                ? `${Math.floor(technical.duration / 60)}:${String(Math.floor(technical.duration % 60)).padStart(2, '0')}`
                : null
        )
    }

    return rows
})

const loadTextPreview = async () => {
    previewError.value = ''
    if (!isText.value) {
        return
    }
    try {
        textContent.value = await requestFetch<string>(previewUrl.value, {
            responseType: 'text'
        })
    } catch {
        handlePreviewError()
    }
}
const requestFetch = useRequestFetch()
await loadTextPreview()
watch(previewUrl, loadTextPreview)
const versionChanged = async () => {
    await refresh()
    await fetchAll()
}

const scanDescription = computed(() => {
    const status = scanState.value?.status

    if (status === 'infected') {
        return localize('Threat detected. This file is quarantined.')
    }
    if (status === 'scanning') {
        return localize('Scanning this file…')
    }
    return localize('Scan incomplete. File access is blocked.')
})
</script>

<style scoped>
@reference "~/assets/css/tailwind.css";

@layer components {
    .detail-tab {
        @apply min-h-8 rounded-md border-0 bg-transparent px-2 py-1.5 text-muted;
        @apply cursor-pointer text-sm leading-normal font-medium hover:text-foreground is-active:bg-raised;
        @apply is-active:text-foreground;
        @apply focus-visible:outline-2 disabled:cursor-wait is-active:font-semibold;
        @apply focus-visible:outline-offset-2 focus-visible:outline-accent;
    }
}
</style>
