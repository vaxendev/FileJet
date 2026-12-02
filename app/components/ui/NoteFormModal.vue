<template>
    <Teleport to="body">
        <Transition name="modal">
            <div
                v-if="open"
                class="note-overlay fixed inset-0 z-9999 flex items-center justify-center bg-black/65
                    p-4"
                @pointerdown="
                    backdropPressed =
                        $event.button === 0 && $event.target === $event.currentTarget
                "
                @pointerup="
                    backdropPressed =
                        backdropPressed && $event.target === $event.currentTarget
                "
                @pointercancel="backdropPressed = false"
                @click.self="closeFromBackdrop"
            >
                <div
                    ref="dialog"
                    class="note-modal-conteiner max-h-[calc(100dvh_-_2rem)] w-full max-w-144
                        overflow-y-auto rounded-xl border border-divider bg-surface p-6 text-content
                        max-phone:p-4"
                    @keydown.esc="closeModal"
                    @keydown.tab="trapFocus"
                >
                    <div class="note-modal-header flex items-center justify-between gap-3">
                        <div class="header-left flex items-center gap-3">
                            <div
                                class="note-icon flex size-10 shrink-0 items-center justify-center
                                    rounded-md bg-accent/12 text-accent"
                            >
                                <Icon name="solar:notes-bold-duotone" />
                            </div>
                            <div class="header-text min-w-0">
                                <h2
                                    class="m-0 text-[1.1rem] font-semibold text-foreground"
                                    id="note-modal-title"
                                >
                                    {{
                                        isEditing
                                            ? $msg('Edit note')
                                            : $msg('Create a note')
                                    }}
                                </h2>
                                <p class="m-0 mt-1 text-sm leading-normal text-muted">
                                    {{
                                        isEditing
                                            ? $msg('Make changes to your note.')
                                            : $msg('Capture your ideas and thoughts.')
                                    }}
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            class="clouse-button flex size-8 shrink-0 cursor-pointer items-center
                                justify-center rounded-md border border-control-border bg-raised p-0
                                text-label focus-visible:outline-2 focus-visible:outline-offset-2
                                focus-visible:outline-accent hover:enabled:bg-raised
                                disabled:cursor-wait disabled:opacity-60"
                            :disabled="isLoading"
                            @click="closeModal"
                        >
                            <Icon name="solar:close-circle-linear" />
                        </button>
                    </div>
                    <form @submit.prevent="saveNote">
                        <div class="note-modal-body flex flex-col gap-4 px-0 py-4">
                            <div class="form-field flex flex-col gap-2">
                                <div
                                    class="fielad-header flex items-center justify-between gap-2 text-sm
                                        leading-normal"
                                >
                                    <label for="note-form-title">
                                        {{ $msg('Title') }}
                                    </label>
                                    <span class="text-xs leading-[inherit] text-muted">
                                        {{ title.length }} / 32
                                    </span>
                                </div>
                                <input
                                    class="w-full min-w-0 rounded-md border border-control-border
                                        bg-input p-3 text-sm leading-normal text-content outline-none
                                        focus:border-accent disabled:cursor-wait disabled:opacity-60"
                                    id="note-form-title"
                                    ref="titleInput"
                                    v-model="title"
                                    type="text"
                                    maxlength="32"
                                    :placeholder="$msg('Enter your title...')"
                                    autocomplete="off"
                                    required
                                    :disabled="isLoading"
                                />
                            </div>
                            <div class="form-field flex flex-col gap-2">
                                <MarkdownEditor
                                    id="note-form-content"
                                    v-model="content"
                                    :disabled="isLoading"
                                />
                                <span class="text-xs text-muted">
                                    {{ content.length }} {{ $msg('characters') }}
                                </span>
                            </div>
                        </div>
                        <div
                            class="note-modal-footer flex items-center justify-between gap-3
                                max-phone:flex-wrap"
                        >
                            <div
                                class="footer-info flex items-center gap-3 text-xs leading-[inherit]
                                    text-muted"
                            >
                                <Icon name="solar:document-text-linear" />
                                <span>
                                    {{ $msg('Plain text note') }}
                                </span>
                            </div>
                            <div class="footer-actions flex items-center gap-3 max-phone:ml-auto">
                                <button
                                    type="button"
                                    class="cancel-btn inline-flex min-h-10 cursor-pointer items-center
                                        justify-center gap-2 rounded-md border border-control-border
                                        bg-raised px-3 py-2 text-sm leading-normal font-medium
                                        text-foreground focus-visible:outline-2
                                        focus-visible:outline-offset-2 focus-visible:outline-accent
                                        hover:enabled:bg-raised disabled:cursor-wait
                                        disabled:opacity-60"
                                    :disabled="isLoading"
                                    @click="closeModal"
                                >
                                    {{ $msg('Cancel') }}
                                </button>
                                <button
                                    type="submit"
                                    class="save-btn inline-flex min-h-10 cursor-pointer items-center
                                        justify-center gap-2 rounded-md border border-primary
                                        bg-primary px-3 py-2 text-sm leading-normal font-medium
                                        text-on-primary focus-visible:outline-2
                                        focus-visible:outline-offset-2 focus-visible:outline-accent
                                        hover:enabled:bg-primary/85 disabled:cursor-wait
                                        disabled:opacity-60"
                                    :disabled="!canSubmit"
                                >
                                    <Icon
                                        :name="submitButtonIcon"
                                    />
                                    {{
                                        submitButtonLabel
                                    }}
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
import { noteSchema } from '~~/shared/schemas/note'

interface NoteData {
    id: string
    title: string
    content: string
}

const props = withDefaults(
    defineProps<{
        open: boolean
        mode?: 'create' | 'edit'
        note?: NoteData | null
    }>(),
    {
        mode: 'create',
        note: null
    }
)

const emit = defineEmits<{
    close: []
    saved: []
}>()

const { isLoading, createNote, updateNote } = useNoteActions()
const { openToast } = useToast()

const title = ref('')
const content = ref('')
const titleInput = ref<HTMLInputElement | null>(null)
const dialog = ref<HTMLElement | null>(null)
let backdropPressed = false

const closeFromBackdrop = () => {
    const shouldClose = backdropPressed
    backdropPressed = false
    if (shouldClose) {
        closeModal()
    }
}

const isEditing = computed(() => {
    return props.mode === 'edit'
})

const canSubmit = computed(() => {
    return (
        noteSchema.safeParse({
            title: title.value,
            content: content.value
        }).success && !isLoading.value
    )
})

watch(
    () => {
        return [props.open, props.mode, props.note] as const
    },
    async () => {
        if (!props.open) {
            return
        }

        title.value = isEditing.value ? (props.note?.title ?? '') : ''
        content.value = isEditing.value ? (props.note?.content ?? '') : ''
        await nextTick()
        titleInput.value?.focus()
    },
    {
        immediate: true
    }
)

const trapFocus = (event: KeyboardEvent) => {
    const fields = dialog.value?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), textarea:not(:disabled), a[href]'
    )

    if (!fields?.length) {
        event.preventDefault()

        return
    }

    const visible = Array.from(fields).filter(field => {
        return field.getClientRects().length
    })
    if (!visible.length) {
        event.preventDefault()
        return
    }
    const first = visible[0]!
    const last = visible[visible.length - 1]!

    if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
    }
}

const closeModal = () => {
    if (isLoading.value) {
        return
    }

    emit('close')
}

const saveNote = async () => {
    if (isLoading.value) {
        return
    }

    const result = noteSchema.safeParse({
        title: title.value,
        content: content.value
    })

    if (!result.success) {
        openToast(result.error.issues[0]?.message ?? localize('Invalid note.'), 'error', {
            notification: false
        })

        return
    }

    if (isEditing.value && !props.note?.id) {
        openToast(localize('No note selected.'), 'error', {
            notification: false
        })

        return
    }

    try {
        if (isEditing.value) {
            await updateNote(props.note!.id, result.data)
        } else {
            await createNote(result.data)
        }

        openToast(
            isEditing.value
                ? localize('Note updated successfully.')
                : localize('Note created successfully.'),
            'success',
            {
                notification: {
                    title: isEditing.value ? localize('Note updated') : localize('Note created'),
                    category: 'library',
                    href: '/notes'
                }
            }
        )

        emit('saved')
        closeModal()
    } catch (err: any) {
        openToast(resolveApiError(err, localize('Failed to save note.')), 'error')
    }
}

const submitButtonIcon = computed(() => {
    if (isLoading.value) {
        return 'solar:refresh-linear'
    }
    if (isEditing.value) {
        return 'solar:diskette-linear'
    }
    return 'solar:add-circle-linear'
})

const submitButtonLabel = computed(() => {
    if (isLoading.value) {
        return localize('Saving...')
    }
    if (isEditing.value) {
        return localize('Save changes')
    }
    return localize('Create note')
})
</script>
