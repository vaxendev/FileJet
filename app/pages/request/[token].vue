<template>
    <main
        :style="inboxAccent"
        class="flex min-h-dvh items-center justify-center bg-canvas p-4 text-foreground"
    >
        <section class="w-full max-w-xl rounded-2xl border border-divider bg-surface p-6 sm:p-8">
            <div class="mb-7 flex items-center gap-2">
                <BrandMark
                    accent-color="indigo"
                    class="size-9"
                />
                <span class="text-lg font-bold">
                    FileJet
                </span>
                <span class="ml-auto rounded-md bg-accent/10 px-2 py-1 text-xs text-accent">
                    {{ $msg('File request') }}
                </span>
            </div>
            <p
                v-if="pending"
                role="status"
                class="py-10 text-center text-sm text-muted"
            >
                {{ $msg('Loading file request…') }}
            </p>
            <div
                v-else-if="error || !request"
                class="py-8 text-center"
            >
                <Icon
                    name="solar:link-broken-linear"
                    size="40"
                    class="text-muted"
                />
                <h1 class="mt-4 text-xl font-semibold">
                    {{ $msg('File request unavailable') }}
                </h1>
                <p class="mt-3 text-sm leading-6 text-muted">
                    {{ $msg(requestErrorMessage || '') }}
                </p>
                <button
                    v-if="!error?.statusCode || error.statusCode >= 500"
                    class="inbox-button mt-5"
                    @click="refresh()"
                >
                    {{ $msg('Try again') }}
                </button>
            </div>
            <template v-else>
                <span
                    class="mb-4 grid size-12 place-items-center rounded-xl bg-accent/10 text-accent"
                >
                    <Icon
                        name="solar:inbox-in-linear"
                        size="27"
                    />
                </span>
                <h1 class="text-2xl font-semibold break-words">
                    {{ request.title }}
                </h1>
                <p
                    v-if="request.description"
                    class="mt-3 text-sm leading-6 break-words whitespace-pre-wrap text-label"
                >
                    {{ request.description }}
                </p>
                <p class="mt-3 text-sm leading-6 text-muted">
                    {{
                        $msg(
                            'Send files for the recipient to review. No account needed. Your uploads are visible only to the recipient.'
                        )
                    }}
                </p>
                <div
                    v-if="uploadedCount"
                    role="status"
                    class="mt-6 rounded-xl border border-accent/30 bg-accent/10 p-5 text-center"
                >
                    <Icon
                        name="solar:check-circle-linear"
                        size="34"
                        class="text-accent"
                    />
                    <h2 class="mt-2 font-semibold">
                        {{ $msg('Files sent successfully') }}
                    </h2>
                    <p class="mt-2 text-sm text-label">
                        {{ $countMsg('filesDelivered', uploadedCount) }}
                    </p>
                    <button
                        type="button"
                        class="inbox-button mt-4"
                        @click="sendMore"
                    >
                        {{ $msg('Send more files') }}
                    </button>
                </div>
                <form
                    v-else
                    class="mt-6 flex flex-col gap-4"
                    @submit.prevent="upload"
                >
                    <label class="flex flex-col gap-2 text-sm text-label">
                        {{ $msg('Your name') }}
                        <span class="text-xs text-muted">
                            {{ $msg('Optional · shown to the recipient') }}
                        </span>
                        <input
                            v-model="senderName"
                            maxlength="100"
                            autocomplete="name"
                            class="inbox-input"
                            :disabled="sending"
                        />
                    </label>
                    <label class="flex flex-col gap-2 text-sm text-label">
                        {{ $msg('Note to the recipient') }}
                        <span class="text-xs text-muted">
                            {{ $msg('Optional · up to 1000 characters') }}
                        </span>
                        <textarea
                            v-model="senderNote"
                            maxlength="1000"
                            rows="3"
                            class="inbox-input resize-y"
                            :disabled="sending"
                            :placeholder="$msg('Tell the recipient about these files…')"
                        />
                    </label>
                    <p
                        v-if="senderDraftSaved"
                        class="text-xs text-muted"
                    >
                        {{
                            $msg(
                                'Your name and note are saved on this browser until you send the files.'
                            )
                        }}
                        <button
                            type="button"
                            class="underline"
                            :disabled="sending"
                            @click="clearSenderDraft"
                        >
                            {{ $msg('Discard draft') }}
                        </button>
                    </p>
                    <div
                        class="rounded-xl border border-dashed p-6 text-center"
                        :class="
                            dragging
                                ? 'border-accent bg-accent/10'
                                : 'border-control-border bg-canvas'
                        "
                        @dragover.prevent="dragging = true"
                        @dragleave.prevent="dragging = false"
                        @drop.prevent="drop"
                    >
                        <Icon
                            name="solar:cloud-upload-linear"
                            size="36"
                            class="text-accent"
                        />
                        <p class="mt-3 text-sm font-medium">
                            {{ $msg('Add files or drop them here') }}
                        </p>
                        <p class="mt-2 text-xs leading-5 text-muted">
                            {{ $msg('Up to') }} {{ request.maxFilesPerUpload }}
                            {{ $msg('files ·') }} {{ formatFileSize(request.maxFileSize) }}
                            {{ $msg('each · 50 MB per upload') }}
                        </p>
                        <input
                            :id="inputId"
                            ref="fileInput"
                            type="file"
                            multiple
                            class="sr-only"
                            :disabled="sending"
                            @change="choose"
                        />
                        <button
                            type="button"
                            class="inbox-button mt-4"
                            :disabled="sending"
                            @click="fileInput?.click()"
                        >
                            {{ $msg('Add files') }}
                        </button>
                    </div>
                    <div
                        v-if="files.length"
                        class="flex flex-col gap-2"
                    >
                        <div class="flex items-center justify-between gap-3">
                            <p class="text-xs text-muted">
                                {{ $countMsg('filesSelected', files.length) }}
                            </p>
                            <button
                                type="button"
                                class="inbox-button text-danger!"
                                :disabled="sending"
                                :aria-label="$msg('Remove all files')"
                                @click="removeAllFiles"
                            >
                                <Icon name="solar:trash-bin-trash-linear" />{{ $msg('Remove all') }}
                            </button>
                        </div>
                        <ul
                            :aria-label="$msg('Selected files')"
                            class="flex flex-col gap-2"
                        >
                            <li
                                v-for="(file, index) in files"
                                :key="index"
                                class="flex min-w-0 items-center gap-3 rounded-lg border border-divider
                                    px-3 py-2"
                            >
                                <Icon
                                    name="solar:document-linear"
                                    class="shrink-0 text-accent"
                                />
                                <div class="min-w-0 flex-1">
                                    <p class="truncate text-sm">
                                        {{ file.name }}
                                    </p>
                                    <p class="mt-1 text-xs text-muted">
                                        {{ formatFileSize(file.size) }}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    :aria-label="$msg('Remove {p0}', { p0: file.name })"
                                    :disabled="sending"
                                    class="inbox-icon"
                                    @click="removeFile(index)"
                                >
                                    <Icon
                                        name="solar:close-circle-linear"
                                        size="20"
                                    />
                                </button>
                            </li>
                        </ul>
                    </div>
                    <p
                        v-if="uploadError"
                        role="alert"
                        class="text-sm leading-6 text-danger"
                    >
                        {{ $msg(uploadError || '') }}
                    </p>
                    <div
                        v-if="sending"
                        role="status"
                    >
                        <progress
                            :value="progress"
                            max="100"
                            class="h-2 w-full accent-accent"
                        />
                        <p class="mt-2 text-center text-xs text-muted">
                            {{
                                progress === 100
                                    ? $msg('Finishing upload…')
                                    : $msg('Uploading… {p0}%', { p0: progress })
                            }}
                        </p>
                    </div>
                    <button
                        type="submit"
                        class="inbox-button inbox-primary w-full"
                        :disabled="sending || !files.length"
                    >
                        <Icon
                            name="solar:upload-linear"
                            size="19"
                        />{{ sending ? $msg('Sending files…') : $msg('Send files') }}
                    </button>
                    <p class="text-center text-xs leading-5 text-muted">
                        {{
                            $msg(
                                'You can upload files here. Other files in the recipient’s account remain private.'
                            )
                        }}
                    </p>
                </form>
            </template>
        </section>
    </main>
</template>

<script setup lang="ts">
import type { PublicFileRequest } from '~~/shared/types/inbox'
import { formatFileSize } from '~/utils/file'
import { getAccentColor } from '~/utils/appearance'
import { browserDraftStorage, readFormDraft, writeFormDraft } from '~/utils/formDraft'
import { uploadResumably } from '~/utils/resumableUpload'
import { parseSender } from '~~/shared/utils/sender'
definePageMeta({
    layout: false
})
useHead({
    get title() {
        return localize('Send files · FileJet')
    },
    meta: [
        {
            name: 'robots',
            content: 'noindex, nofollow'
        },
        {
            name: 'referrer',
            content: 'no-referrer'
        }
    ]
})
const { resolvedTheme } = useTheme()
const inboxAccent = computed(() => {
    const indigo = getAccentColor('indigo')
    return {
        '--color-primary': indigo.primary,
        '--color-accent': resolvedTheme.value === 'light' ? indigo.primary : indigo.accent,
        '--color-highlight': indigo.highlight
    }
})
const route = useRoute()
const inputId = useId()

const token = computed(() => {
    return String(route.params.token)
})
const {
    data: request,
    pending,
    error,
    refresh
} = await useFetch<PublicFileRequest>(() => {
    return `/api/requests/${encodeURIComponent(token.value)}`
})
const requestErrorMessage = computed(() => {
    return localize(
        (
            error.value?.data as
                | {
                      message?: string
                  }
                | undefined
        )?.message ||
            localize(
                'This request may be closed, expired, or removed. Ask the sender for a new link.'
            )
    )
})
const files = ref<File[]>([])
const senderName = ref('')
const senderNote = ref('')
const uploadError = ref('')

const senderDraftSaved = ref(false)
const senderDraftKey = computed(() => {
    return `filejet:sender-draft:${token.value}`
})
let senderDraftReady = false
const clearSenderDraft = () => {
    senderName.value = ''
    senderNote.value = ''
    writeFormDraft(browserDraftStorage(), senderDraftKey.value, null)
    senderDraftSaved.value = false
}
onMounted(() => {
    const saved = readFormDraft<{
        senderName: string
        senderNote: string
    }>(
        browserDraftStorage(),
        senderDraftKey.value,
        (
            value
        ): value is {
            senderName: string
            senderNote: string
        } => {
            try {
                if (!value || typeof value !== 'object') {
                    return false
                }
                parseSender(value)
                return true
            } catch {
                return false
            }
        }
    )
    if (saved) {
        senderName.value = saved.senderName ?? ''
        senderNote.value = saved.senderNote ?? ''
        senderDraftSaved.value = true
    }
    senderDraftReady = true
})
watch(
    [senderName, senderNote],
    () => {
        if (!senderDraftReady) {
            return
        }
        senderDraftSaved.value = writeFormDraft(
            browserDraftStorage(),
            senderDraftKey.value,
            senderName.value || senderNote.value
                ? {
                      senderName: senderName.value,
                      senderNote: senderNote.value
                  }
                : null
        )
    },
    {
        flush: 'sync'
    }
)
const sending = ref(false)
const dragging = ref(false)
const progress = ref(0)
const uploadedCount = ref(0)
const fileInput = ref<HTMLInputElement | null>(null)

let activeUpload: AbortController | null = null
const addFiles = (selected: File[]) => {
    const currentRequest = request.value

    if (sending.value || !currentRequest) {
        return
    }
    uploadError.value = ''
    if (!selected.length) {
        return
    }
    const nextFiles = [...files.value, ...selected]
    if (nextFiles.length > currentRequest.maxFilesPerUpload) {
        uploadError.value = localize('Add up to {p0} files in total.', {
            p0: currentRequest.maxFilesPerUpload
        })
        return
    }
    if (
        selected.some(file => {
            return file.size > currentRequest.maxFileSize
        })
    ) {
        uploadError.value = localize('Each file must be {p0} or smaller.', {
            p0: formatFileSize(currentRequest.maxFileSize)
        })
        return
    }
    if (
        nextFiles.reduce((total, file) => {
            return total + file.size
        }, 0) >
        50 * 1024 * 1024
    ) {
        uploadError.value = localize('Upload up to 50 MB at a time.')
        return
    }
    files.value = nextFiles
}
const choose = (event: Event) => {
    const input = event.target as HTMLInputElement
    addFiles(Array.from(input.files ?? []))
    input.value = ''
}
const drop = (event: DragEvent) => {
    dragging.value = false
    addFiles(Array.from(event.dataTransfer?.files ?? []))
}
const removeFile = (index: number) => {
    if (!sending.value) {
        files.value.splice(index, 1)
        uploadError.value = ''
    }
}
const removeAllFiles = () => {
    if (!sending.value) {
        files.value = []
        uploadError.value = ''
        if (fileInput.value) {
            fileInput.value.value = ''
        }
    }
}
const sendMore = async () => {
    await refresh()
    uploadedCount.value = 0
}
const upload = async () => {
    if (sending.value || !files.value.length) {
        return
    }
    activeUpload = new AbortController()
    sending.value = true
    uploadError.value = ''
    progress.value = 0
    try {
        const result = await uploadResumably(files.value, {
            kind: 'inbox',
            requestToken: token.value,
            scope: `request:${token.value}`,
            get label() {
                return localize('Inbox files')
            },
            senderName: senderName.value,
            senderNote: senderNote.value,
            signal: activeUpload.signal,
            onProgress: (loaded, total, finishing) => {
                if (finishing) {
                    progress.value = 100
                } else if (total) {
                    progress.value = Math.floor((loaded / total) * 100)
                } else {
                    progress.value = 0
                }
            }
        })
        uploadedCount.value = Number(result.uploadedCount)
        files.value = []
        clearSenderDraft()
    } catch (error: any) {
        uploadError.value = resolveApiError(error, localize('Could not send files.'))
    } finally {
        sending.value = false
        activeUpload = null
    }
}
onBeforeUnmount(() => {
    return activeUpload?.abort()
})
onBeforeRouteLeave(() => {
    return (
        !sending.value ||
        window.confirm(localize('Your upload is still in progress. Leave this page?'))
    )
})
</script>
