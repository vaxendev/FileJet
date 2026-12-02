<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            aria-labelledby="request-form-title"
            class="request-dialog"
            @cancel.prevent="close"
            @pointerdown="onPointerDown"
            @click.self="onBackdropClick"
            @close="emit('close')"
        >
            <form
                class="flex flex-col gap-4 p-6"
                @submit.prevent="save"
            >
                <div class="flex items-start justify-between gap-4">
                    <div>
                        <h2
                            id="request-form-title"
                            class="text-lg font-semibold text-foreground"
                        >
                            {{ inbox ? $msg('Edit inbox') : $msg('Create inbox') }}
                        </h2>
                        <p class="mt-1 text-sm text-muted">
                            {{
                                inbox
                                    ? $msg('Update this inbox’s name and collection settings.')
                                    : $msg('Collect files and review them before saving.')
                            }}
                        </p>
                    </div>
                    <button
                        type="button"
                        class="inbox-icon"
                        :aria-label="$msg('Close')"
                        :disabled="saving"
                        @click="close"
                    >
                        <Icon
                            name="solar:close-circle-linear"
                            size="23"
                        />
                    </button>
                </div>
                <label class="request-field">
                    {{ $msg('Title') }}<input
                        ref="titleInput"
                        v-model="title"
                        required
                        maxlength="120"
                        :placeholder="$msg('e.g. Project documents')"
                        class="inbox-input"
                                       />
                </label>
                <label class="request-field">
                    {{ $msg('Description') }}
                    <span class="text-muted">
                        {{ $msg('(optional)') }}
                    </span>
                    <textarea
                        v-model="description"
                        maxlength="1000"
                        rows="3"
                        :placeholder="$msg('Tell people what to send…')"
                        class="inbox-input resize-y"
                    />
                </label>
                <div class="request-field">
                    <span>
                        {{ $msg('Default FileJet folder') }}
                    </span>
                    <FormSelect
                        v-model="folderId"
                        :label="$msg('Default FileJet folder')"
                        :options="destinationOptions"
                        :disabled="loadingFolders || saving"
                    />
                </div>
                <p class="text-xs leading-5 text-muted">
                    {{
                        $msg(
                            'You can choose a different destination each time you approve a file.'
                        )
                    }}
                </p>
                <p
                    v-if="folderError"
                    role="alert"
                    class="text-sm text-danger"
                >
                    {{ folderError }}
                    <button
                        type="button"
                        class="underline"
                        @click="loadFolders"
                    >
                        {{ $msg('Try again') }}
                    </button>
                </p>
                <div class="grid grid-cols-2 gap-4 max-mobile:grid-cols-1">
                    <label class="request-field">
                        {{ $msg('Limit per file (MB)') }}<input
                            v-model.number="maxSize"
                            type="number"
                            required
                            :min="1 / 1048576"
                            max="25"
                            step="any"
                            class="inbox-input"
                                                         />
                    </label>
                    <label class="request-field">
                        {{ $msg('Total file limit') }}<input
                            v-model.number="maxFiles"
                            type="number"
                            required
                            :min="Math.max(1, inbox?.receivedCount ?? 1)"
                            max="1000"
                            step="1"
                            class="inbox-input"
                                                      />
                    </label>
                </div>
                <div class="request-field">
                    <span>
                        {{ $msg('Link expires') }}
                    </span>
                    <FormSelect
                        v-model="expiryDays"
                        :label="$msg('Link expires')"
                        :options="expiryOptions"
                        :disabled="saving"
                    />
                </div>
                <p
                    class="rounded-lg border border-divider bg-canvas p-3 text-xs leading-5 text-muted"
                >
                    {{
                        $msg(
                            'Incoming files stay in Inbox until you approve them. Pending files use your storage space. Anyone with the link can upload without seeing your files.'
                        )
                    }}
                </p>
                <p
                    v-if="errorMessage"
                    role="alert"
                    class="text-sm text-danger"
                >
                    {{ $msg(errorMessage || '') }}
                </p>
                <div
                    v-if="draftStored"
                    class="flex flex-wrap items-center justify-between gap-2 text-xs text-muted"
                    role="status"
                >
                    <span>
                        {{
                            draftRestored
                                ? $msg('Draft restored.')
                                : $msg('Draft saved on this browser.')
                        }}
                    </span>
                    <button
                        type="button"
                        class="underline"
                        :disabled="saving"
                        @click="discardDraft"
                    >
                        {{ $msg('Discard draft') }}
                    </button>
                </div>
                <div class="mt-1 flex justify-end gap-2">
                    <button
                        type="button"
                        class="inbox-button"
                        :disabled="saving"
                        @click="close"
                    >
                        {{ $msg('Cancel') }}
                    </button>
                    <button
                        type="submit"
                        class="inbox-button inbox-primary"
                        :disabled="saving || loadingFolders || !!folderError"
                    >
                        {{ submitLabel }}
                    </button>
                </div>
            </form>
        </dialog>
    </Teleport>
</template>

<script setup lang="ts">
import type { FileRequestItem } from '~~/shared/types/inbox'
import { inboxDraftSchema, type InboxDraft } from '~~/shared/schemas/inboxDraft'
import { browserDraftStorage, readFormDraft, writeFormDraft } from '~/utils/formDraft'
const props = withDefaults(
    defineProps<{
        open: boolean
        inbox?: FileRequestItem | null
    }>(),
    {
        inbox: null
    }
)
const emit = defineEmits<{
    close: []
    saved: []
}>()
const dialog = ref<HTMLDialogElement | null>(null)
const titleInput = ref<HTMLInputElement | null>(null)
const title = ref('')
const description = ref('')
const folderId = ref('')
const errorMessage = ref('')

const maxSize = ref<number | ''>(10)
const maxFiles = ref<number | ''>(100)
const expiryDays = ref(7)

const saving = ref(false)
const submitLabel = computed(() => {
    if (saving.value) {
        return localize('Saving…')
    }
    if (props.inbox) {
        return localize('Save changes')
    }
    return localize('Create inbox')
})

const currentUser = useAuthUser()
const draftKey = computed(() => {
    return currentUser.value
        ? `filejet:inbox-draft:${currentUser.value.id}:${props.inbox?.id ?? 'new'}`
        : ''
})
const draftStored = ref(false)
const draftRestored = ref(false)

let draftReady = false
let originalDraft = ''

const draftValue = () => {
    return {
        title: title.value,
        description: description.value,
        folderId: folderId.value,
        maxSize: maxSize.value,
        maxFiles: maxFiles.value,
        expiryDays: expiryDays.value
    }
}
const applyDraft = (draft: InboxDraft) => {
    title.value = draft.title
    description.value = draft.description
    folderId.value = draft.folderId
    maxSize.value = draft.maxSize
    maxFiles.value = draft.maxFiles
    expiryDays.value = draft.expiryDays
}
const clearDraft = () => {
    if (import.meta.client && draftKey.value) {
        writeFormDraft(browserDraftStorage(), draftKey.value, null)
    }
    draftStored.value = false
    draftRestored.value = false
}
const discardDraft = () => {
    draftReady = false
    applyDraft(JSON.parse(originalDraft))
    clearDraft()
    errorMessage.value = ''
    draftReady = true
}
watch(
    [title, description, folderId, maxSize, maxFiles, expiryDays],
    () => {
        if (!import.meta.client || !props.open || !draftReady || !draftKey.value) {
            return
        }
        const value = draftValue()
        draftStored.value = writeFormDraft(
            browserDraftStorage(),
            draftKey.value,
            JSON.stringify(value) === originalDraft ? null : value
        )
        draftRestored.value = false
    },
    {
        flush: 'sync'
    }
)
const { folders, folderOptions, loadingFolders, folderError, loadFolders } = useInboxFolders()
const destinationOptions = computed(() => {
    return [
        {
            value: '',
            get label() {
                return localize('Files (root)')
            }
        },
        ...folderOptions.value.map(folder => {
            return {
                value: folder.id,
                label: folder.label
            }
        })
    ]
})
const expiryOptions = computed(() => {
    return [
        ...(props.inbox
            ? [
                  {
                      value: -1,
                      label: props.inbox.expiresAt
                          ? localize('Keep current date ({p0})', {
                                p0: new Date(props.inbox.expiresAt).toLocaleString(
                                    currentLocaleTag()
                                )
                            })
                          : localize('Keep no expiration')
                  }
              ]
            : []),
        {
            value: 1,
            get label() {
                return localize('In 1 day')
            }
        },
        {
            value: 7,
            get label() {
                return localize('In 7 days')
            }
        },
        {
            value: 30,
            get label() {
                return localize('In 30 days')
            }
        },
        {
            value: 0,
            get label() {
                return localize('Never')
            }
        }
    ]
})
const close = () => {
    if (!saving.value) {
        emit('close')
    }
}
let pointerStartedOutside = false
const isOutsideDialog = (event: MouseEvent) => {
    const bounds = dialog.value?.getBoundingClientRect()
    return (
        !!bounds &&
        (event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom)
    )
}
const onPointerDown = (event: PointerEvent) => {
    pointerStartedOutside = event.target === dialog.value && isOutsideDialog(event)
}
const onBackdropClick = (event: MouseEvent) => {
    const shouldClose = pointerStartedOutside && isOutsideDialog(event)
    pointerStartedOutside = false
    if (shouldClose) {
        close()
    }
}
watch(
    () => {
        return props.open
    },
    async open => {
        pointerStartedOutside = false
        draftReady = false
        if (!open) {
            dialog.value?.close()
            return
        }
        title.value = props.inbox?.title ?? ''
        description.value = props.inbox?.description ?? ''
        folderId.value = props.inbox?.folderId ?? ''
        errorMessage.value = ''
        maxSize.value = (props.inbox?.maxFileSize ?? 10485760) / 1048576
        maxFiles.value = props.inbox?.maxFiles ?? 100
        expiryDays.value = props.inbox ? -1 : 7
        originalDraft = JSON.stringify(draftValue())
        const draft =
            import.meta.client && draftKey.value
                ? readFormDraft<InboxDraft>(
                      browserDraftStorage(),
                      draftKey.value,
                      (value): value is InboxDraft => {
                          return inboxDraftSchema.safeParse(value).success
                      }
                  )
                : null
        draftStored.value = draftRestored.value = !!draft
        if (draft) {
            applyDraft(draft)
        }
        draftReady = true
        await nextTick()
        if (!props.open || !dialog.value?.isConnected) {
            return
        }
        if (!dialog.value.open) {
            dialog.value.showModal()
        }
        titleInput.value?.focus()
        await loadFolders()
        if (
            folderId.value &&
            !folders.value.some(folder => {
                return folder.id === folderId.value
            })
        ) {
            folderId.value = ''
        }
        draftReady = props.open
    },
    {
        flush: 'post'
    }
)
const getExpiration = () => {
    if (expiryDays.value === -1) {
        return props.inbox?.expiresAt ?? null
    }
    if (expiryDays.value) {
        return new Date(Date.now() + expiryDays.value * 86400000).toISOString()
    }
    return null
}

const save = async () => {
    if (saving.value || loadingFolders.value || folderError.value) {
        return
    }
    saving.value = true
    errorMessage.value = ''
    try {
        await $fetch(props.inbox ? `/api/inbox/${props.inbox.id}` : '/api/inbox', {
            method: props.inbox ? 'PATCH' : 'POST',
            body: {
                title: title.value,
                description: description.value,
                folderId: folderId.value || null,
                maxFileSize: Math.round(Number(maxSize.value) * 1024 * 1024),
                maxFiles: maxFiles.value,
                expiresAt: getExpiration()
            }
        })
        draftReady = false
        clearDraft()
        emit('saved')
        emit('close')
    } catch (error: any) {
        errorMessage.value = resolveApiError(error, localize('Could not save inbox.'))
    } finally {
        saving.value = false
    }
}
</script>

<style scoped>
.request-dialog {
    margin: auto;
    width: min(34rem, calc(100% - 2rem));
    max-height: calc(100dvh - 2rem);
    overflow: auto;
    padding: 0;
    border: 1px solid var(--color-divider);
    border-radius: 1rem;
    background: var(--color-surface);
    color: var(--color-foreground);
}
.request-dialog::backdrop {
    background: #0009;
    backdrop-filter: blur(3px);
}
.request-field {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    font-size: 0.875rem;
    color: var(--color-label);
}
</style>
