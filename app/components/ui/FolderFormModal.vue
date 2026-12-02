<template>
    <Teleport to="body">
        <dialog
            ref="dialog"
            class="folder-modal max-h-[calc(100dvh_-_2rem)] w-[min(28rem,_calc(100vw_-_2rem))]
                overflow-y-auto rounded-2xl border border-control-border bg-surface p-0
                text-foreground shadow-[0_24px_80px_#0006] backdrop:bg-[#0009]"
            @cancel.prevent="close"
            v-on="backdrop"
        >
            <form
                class="p-6"
                @submit.prevent="save"
            >
                <div class="modal-header flex items-center gap-3">
                    <div
                        class="modal-icon grid size-11 shrink-0 place-items-center rounded-[10px]
                            bg-accent/12 text-2xl leading-[inherit] text-accent"
                    >
                        <Icon name="solar:folder-bold" />
                    </div>
                    <div class="modal-heading min-w-0 flex-1">
                        <h2
                            class="m-0 text-[1.1rem]"
                            :id="`${id}-title`"
                        >
                            {{ isEditing ? $msg('Rename folder') : $msg('New folder') }}
                        </h2>
                        <p
                            class="m-0 mt-[0.35rem] text-[0.8rem] leading-normal text-heading-muted"
                            :id="`${id}-description`"
                        >
                            {{
                                isEditing
                                    ? $msg('Choose a new name for your folder.')
                                    : $msg('Keep your files organized in one place.')
                            }}
                        </p>
                    </div>
                    <button
                        type="button"
                        class="close-button inline-flex min-h-8 w-8 shrink-0 cursor-pointer items-center
                            justify-center gap-2 rounded-md border-0 bg-transparent p-0
                            text-[1.35rem] text-heading-muted focus-visible:outline-2
                            focus-visible:outline-offset-3 focus-visible:outline-accent
                            disabled:cursor-not-allowed disabled:opacity-50"
                        :disabled="isLoading"
                        @click="close"
                    >
                        <Icon name="solar:close-circle-linear" />
                    </button>
                </div>
                <div class="form-field mx-0 my-6 flex flex-col gap-2">
                    <label
                        class="text-sm leading-[inherit] font-medium"
                        :for="`${id}-name`"
                    >
                        {{ $msg('Folder name') }}
                    </label>
                    <input
                        class="min-h-11 w-full rounded-md border border-control-border bg-canvas px-3
                            py-[0.6rem] text-sm leading-[inherit] text-foreground focus:outline-none
                            is-invalid:border-danger focus:valid-field:border-accent"
                        :id="`${id}-name`"
                        ref="nameInput"
                        v-model="name"
                        :class="{ invalid: Boolean(message) }"
                        type="text"
                        :placeholder="$msg('Untitled folder')"
                        autocomplete="off"
                        maxlength="255"
                        required
                        :disabled="isLoading"
                        @input="saveError = ''"
                    />
                    <p
                        v-if="message"
                        :id="`${id}-error`"
                        class="form-error m-0 text-[0.8rem] leading-normal wrap-anywhere text-danger"
                    >
                        {{ message }}
                    </p>
                </div>
                <div class="modal-footer flex flex-wrap justify-end gap-2">
                    <button
                        type="button"
                        class="cancel-button inline-flex min-h-10 cursor-pointer items-center
                            justify-center gap-2 rounded-md border border-control-border bg-raised
                            px-[0.9rem] py-0 text-sm leading-[inherit] text-content
                            focus-visible:outline-2 focus-visible:outline-offset-3
                            focus-visible:outline-accent hover:enabled:bg-control-border
                            disabled:cursor-not-allowed disabled:opacity-50"
                        :disabled="isLoading"
                        @click="close"
                    >
                        {{ $msg('Cancel') }}
                    </button>
                    <button
                        type="submit"
                        class="save-button inline-flex min-h-10 cursor-pointer items-center
                            justify-center gap-2 rounded-md border border-primary bg-primary
                            px-[0.9rem] py-0 text-sm leading-[inherit] text-on-primary
                            focus-visible:outline-2 focus-visible:outline-offset-3
                            focus-visible:outline-accent hover:enabled:bg-primary/85
                            disabled:cursor-not-allowed disabled:opacity-50"
                        :disabled="!canSubmit"
                    >
                        <Icon :name="isEditing ? 'solar:pen-bold' : 'solar:add-circle-bold'" />
                        {{
                            submitButtonLabel
                        }}
                    </button>
                </div>
            </form>
        </dialog>
    </Teleport>
</template>

<script setup lang="ts">
import { modalBackdrop } from '~/utils/modalBackdrop'
import { folderNameSchema } from '~~/shared/schemas/folder'

const backdrop = modalBackdrop(() => {
    return close()
})

const props = withDefaults(
    defineProps<{
        open: boolean
        folder?: {
            id: string
            name: string
        } | null
        parentFolderId?: string
    }>(),
    {
        folder: null
    }
)

const emit = defineEmits<{
    close: []
    saved: []
}>()
const id = useId()
const dialog = ref<HTMLDialogElement | null>(null)
const nameInput = ref<HTMLInputElement | null>(null)
const name = ref('')
const saveError = ref('')
const { isLoading, createFolder, renameFolder } = useFolderActions()
const { openToast } = useToast()
const isEditing = computed(() => {
    return Boolean(props.folder)
})
const validation = computed(() => {
    return folderNameSchema.safeParse(name.value)
})

const message = computed(() => {
    return localize(
        saveError.value ||
            (name.value && !validation.value.success
                ? validation.value.error.issues[0]?.message
                : '')
    )
})

const canSubmit = computed(() => {
    return (
        validation.value.success &&
        !isLoading.value &&
        (!props.folder || name.value.trim() !== props.folder.name)
    )
})

const close = () => {
    if (!isLoading.value) {
        emit('close')
    }
}

watch(
    () => {
        return [props.open, props.folder] as const
    },
    async () => {
        if (!props.open) {
            dialog.value?.close()

            return
        }

        name.value = props.folder?.name ?? ''
        saveError.value = ''
        await nextTick()

        if (!props.open || !dialog.value?.isConnected) {
            return
        }

        if (!dialog.value.open) {
            dialog.value.showModal()
        }

        nameInput.value?.focus()
        nameInput.value?.select()
    },
    {
        immediate: true,
        flush: 'post'
    }
)

const save = async () => {
    if (!canSubmit.value || !validation.value.success) {
        return
    }

    saveError.value = ''

    try {
        if (props.folder) {
            await renameFolder(props.folder.id, validation.value.data)
        } else {
            await createFolder(validation.value.data, props.parentFolderId)
        }

        openToast(
            isEditing.value
                ? localize('Folder renamed successfully.')
                : localize('Folder created successfully.'),
            'success',
            {
                notification: {
                    title: isEditing.value
                        ? localize('Folder renamed')
                        : localize('Folder created'),
                    category: 'library',
                    href: props.parentFolderId
                        ? `/folders/${encodeURIComponent(props.parentFolderId)}`
                        : '/folders'
                }
            }
        )
        emit('saved')
        emit('close')
    } catch (error: any) {
        saveError.value = resolveApiError(error, localize('Could not save folder.'))
    }
}

const submitButtonLabel = computed(() => {
    if (isLoading.value) {
        return localize('Saving...')
    }
    if (isEditing.value) {
        return localize('Save changes')
    }
    return localize('Create folder')
})
</script>
