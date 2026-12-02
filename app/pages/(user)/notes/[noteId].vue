<template>
    <DetailsWorkspace
        ref="workspace"
        :inert="restoring"
        v-if="note"
        v-model="activeTab"
        :title="note.title"
        :summary="formatFileSize(note.size)"
        :item-id="note.id"
        :tags="note.tags"
        @tags-changed="note.tags = $event"
        item-type="note"
        :metadata="metadataRows"
        :share="note.share"
        :is-favorite="isFavorite"
        :busy="busy"
        @back="goBack"
        @download="download"
        @favorite="toggleFavorite"
        @rename="focusTitle"
        @delete="remove"
        @share-changed="note.share = $event"
    >
        <template #mobile-actions>
            <button
                type="button"
                :disabled="busy"
                @click="showHistory"
            >
                <Icon name="solar:history-linear" /> {{ $msg('Version history') }}
            </button>
        </template>
        <template #extra>
            <NoteVersionHistory
                ref="historyPanel"
                :note-id="note.id"
                :revision="note.revision"
                :title="note.title"
                :content="note.content"
                :disabled="dirty || busy"
                :locked="busy"
                @changed="versionRestored"
                @restoring="restoring = $event"
            />
            <OfflineNoteButton
                v-if="!note.effectivelyHidden"
                :note="note"
                :disabled="dirty || busy"
            />
        </template>
        <article
            v-if="!isEditing"
            class="note-reader flex min-h-0 min-w-0 flex-1 flex-col justify-start gap-4 overflow-auto
                overscroll-contain p-5 text-left max-phone:p-3"
        >
            <div
                class="reader-heading m-0 flex w-full min-w-0 shrink-0 flex-wrap items-baseline
                    justify-between gap-2 border-b border-divider pb-4"
            >
                <h2
                    class="m-0 text-lg leading-normal font-semibold tracking-tight wrap-anywhere
                        text-foreground"
                >
                    {{ note.title }}
                </h2>
                <span
                    v-if="dirty"
                    class="unsaved-state text-[0.8125rem] text-muted"
                >
                    {{ $msg('Unsaved changes kept in Edit') }}
                </span>
            </div>
            <MarkdownContent
                v-if="note.content"
                class="note-reading-content m-0 w-full min-w-0"
                :content="note.content"
            />
            <div
                v-else
                class="note-empty flex flex-col items-start gap-2.5 text-left text-muted"
            >
                <Icon
                    class="text-accent"
                    name="solar:notebook-linear"
                    size="2rem"
                />
                <strong class="text-sm leading-[inherit] text-content">
                    {{ $msg('This note is empty') }}
                </strong>
                <p class="m-0 text-[0.8125rem] leading-[1.6]">
                    {{ $msg('Choose Edit to add content.') }}
                </p>
            </div>
        </article>
        <form
            v-else
            class="note-editor flex min-h-0 min-w-0 flex-1 flex-col gap-3 p-5 max-phone:p-3"
            @submit.prevent="save"
        >
            <div class="editor-heading flex flex-wrap items-center justify-between gap-3">
                <label
                    class="text-sm leading-[inherit] font-medium text-foreground"
                    for="note-title"
                >
                    {{ $msg('Note title') }}
                </label>
                <span
                    class="autosave-status text-[0.8125rem] text-muted"
                    role="status"
                    aria-live="polite"
                >
                    {{ saveStatus }}
                </span>
            </div>
            <input
                class="min-w-0 rounded-md border border-control-border bg-control px-3 py-2.5
                    text-content focus:border-accent focus:outline-none"
                id="note-title"
                ref="titleInput"
                v-model="draftTitle"
                maxlength="32"
                required
                :disabled="isDeleting"
            />
            <MarkdownEditor
                class="flex-1 overflow-auto"
                id="note-content"
                v-model="draftContent"
                :disabled="isDeleting"
            />
            <p
                v-if="saveError"
                class="editor-error m-0 text-danger"
            >
                {{ $msg(saveError || '') }}
                <button
                    type="button"
                    class="ml-2 cursor-pointer underline"
                    :disabled="isSaving"
                    @click="flush()"
                >
                    {{ $msg('Retry save') }}
                </button>
            </p>
            <div class="editor-actions flex flex-wrap items-center justify-end gap-3">
                <button
                    class="min-w-0 cursor-pointer rounded-md border border-control-border bg-control
                        px-3 py-2.5 text-content hover:enabled:bg-divider disabled:cursor-not-allowed
                        disabled:opacity-60"
                    type="button"
                    :disabled="busy"
                    @click="cancel"
                >
                    {{ dirty ? $msg('Discard unsaved') : $msg('Done') }}
                </button>
                <button
                    type="submit"
                    class="primary min-w-0 cursor-pointer rounded-md border border-primary bg-primary
                        px-3 py-2.5 text-on-primary hover:enabled:bg-primary/85
                        disabled:cursor-not-allowed disabled:opacity-60"
                    :disabled="busy || !dirty"
                >
                    {{ isSaving ? $msg('Saving...') : $msg('Save') }}
                </button>
            </div>
        </form>
        <template #edit>
            <form
                v-if="isEditing"
                class="note-edit-title flex flex-col gap-3"
                @submit.prevent="save"
            >
                <label
                    class="text-sm leading-[inherit] font-medium text-foreground"
                    for="note-edit-title"
                >
                    {{ $msg('Note title') }}
                </label>
                <input
                    class="min-w-0 rounded-md border border-control-border bg-control px-3 py-2.5
                        text-content focus:border-accent focus:outline-none"
                    id="note-edit-title"
                    v-model="draftTitle"
                    maxlength="32"
                    required
                    :disabled="isDeleting"
                />
                <p
                    class="text-[0.8125rem] text-muted"
                    role="status"
                    aria-live="polite"
                >
                    {{ saveStatus }} {{ $msg('· Changes save automatically.') }}
                </p>
                <p
                    v-if="saveError"
                    class="editor-error m-0 text-[0.8125rem] text-danger"
                >
                    {{ $msg(saveError || '') }}
                </p>
                <div class="editor-actions flex flex-wrap items-center justify-end gap-3">
                    <button
                        class="min-w-0 cursor-pointer rounded-md border border-control-border bg-control
                            px-3 py-2.5 text-content hover:enabled:bg-divider
                            disabled:cursor-not-allowed disabled:opacity-60"
                        type="button"
                        :disabled="isDeleting"
                        @click="cancel"
                    >
                        {{ dirty ? $msg('Discard unsaved') : $msg('Done') }}
                    </button>
                    <button
                        type="submit"
                        class="primary min-w-0 cursor-pointer rounded-md border border-primary
                            bg-primary px-3 py-2.5 text-on-primary hover:enabled:bg-primary/85
                            disabled:cursor-not-allowed disabled:opacity-60"
                        :disabled="busy || !dirty"
                    >
                        {{ isSaving ? $msg('Saving...') : $msg('Save') }}
                    </button>
                </div>
            </form>
        </template>
    </DetailsWorkspace>
    <div
        v-else
        class="detail-error p-5 text-content"
    >
        <h1>
            {{ $msg('Unable to load note') }}
        </h1>
        <p>
            {{ $msg('The note could not be found or accessed.') }}
        </p>
        <button
            class="min-w-0 cursor-pointer rounded-md border border-control-border bg-control px-3 py-2.5
                text-content hover:enabled:bg-divider disabled:cursor-not-allowed disabled:opacity-60"
            type="button"
            @click="refresh()"
        >
            {{ $msg('Try again') }}
        </button>
        <NuxtLink
            class="ml-3 text-accent"
            :to="returnPage.path"
        >
            {{ $msg('Back to') }} {{ returnPage.name }}
        </NuxtLink>
    </div>
</template>

<script setup lang="ts">
import type { NoteDetails } from '~~/shared/types/library'
import { noteSchema } from '~~/shared/schemas/note'
import { formatFileSize, formatFileTime } from '~/utils/file'
import { getFileReturnPage } from '~/utils/fileNavigation'

definePageMeta({
    middleware: 'auth',
    layout: 'user',
    key: route => {
        return route.path
    }
})

const route = useRoute()
const router = useRouter()
const id = route.params.noteId as string

const returnPage = computed(() => {
    return (
        getFileReturnPage(route.query.from) ?? {
            path: '/notes',
            name: 'Notes'
        }
    )
})

const { data: note, refresh } = await useFetch<NoteDetails>(`/api/notes/${encodeURIComponent(id)}`)
const { updateNote, deleteNote, isDeleting } = useNoteActions()
const { addFavorite, removeFavorite } = useFavoriteActions()
const { notes, favorites, fetchFavorites } = useUser()
const { openToast } = useToast()

await fetchFavorites()
const activeTab = ref<'details' | 'edit' | 'share'>(route.query.tab === 'edit' ? 'edit' : 'details')
const isEditing = computed(() => {
    return activeTab.value === 'edit'
})
const titleInput = ref<HTMLInputElement | null>(null)
const isFavoriting = ref(false)
const restoring = ref(false)
const workspace = ref<{
    openDetails: () => Promise<void>
} | null>(null)
const historyPanel = ref<{
    $el: HTMLElement
} | null>(null)
const busy = computed(() => {
    return isSaving.value || isDeleting.value || isFavoriting.value || restoring.value
})
const autosaveBlocked = computed(() => {
    return isDeleting.value || restoring.value
})

const { draftTitle, draftContent, dirty, isSaving, saveError, saveStatus, flush, discard } =
    useNoteAutosave({
        note,
        blocked: autosaveBlocked,
        write: async value => {
            return (await updateNote(id, value)).note
        },
        validate: value => {
            const result = noteSchema.safeParse(value)
            return result.success
                ? null
                : (result.error.issues[0]?.message ?? localize('Invalid note.'))
        },
        saved: value => {
            const listed = notes.value.find(item => {
                return item.id === id
            })
            if (listed) {
                Object.assign(listed, value)
            }
        }
    })

const isFavorite = computed(() => {
    return favorites.value.some(item => {
        return item.note_id === id
    })
})
const showHistory = async () => {
    await workspace.value?.openDetails()
    historyPanel.value?.$el?.scrollIntoView({
        block: 'nearest'
    })
}
const versionRestored = async () => {
    await refresh()
    discard()
    if (note.value) {
        const listed = notes.value.find(item => {
            return item.id === id
        })
        if (listed) {
            Object.assign(listed, note.value)
        }
    }
}

useDetailsHeader(
    'note',
    id,
    computed(() => {
        return note.value?.title ?? 'Note'
    }),
    returnPage
)
useUnsavedChanges(dirty, isSaving, flush)

const goBack = () => {
    return router.push(returnPage.value.path)
}

const cancel = () => {
    if (isSaving.value) {
        return
    }
    discard()
    activeTab.value = 'details'
}

const focusTitle = async () => {
    activeTab.value = 'edit'
    await nextTick()
    titleInput.value?.focus()
    titleInput.value?.select()
}

const save = async () => {
    if (!note.value || !isEditing.value || busy.value || !dirty.value) {
        return
    }
    if (await flush()) {
        activeTab.value = 'details'
        openToast(localize('Note saved successfully.'), 'success')
    }
}

const download = () => {
    const link = document.createElement('a')
    link.href = `/api/notes/${encodeURIComponent(id)}/download`
    link.download = ''
    link.click()
}

const toggleFavorite = async () => {
    if (busy.value) {
        return
    }

    isFavoriting.value = true

    try {
        if (isFavorite.value) {
            await removeFavorite(id, 'note')
        } else {
            await addFavorite(id, 'note')
        }

        await fetchFavorites()
        openToast(localize('Favorite updated.'), 'success')
    } catch (error: any) {
        openToast(resolveApiError(error, localize('Could not update favorite.')), 'error')
    } finally {
        isFavoriting.value = false
    }
}

const remove = async () => {
    if (busy.value) {
        return
    }

    try {
        await deleteNote(id)
        notes.value = notes.value.filter(item => {
            return item.id !== id
        })
        cancel()
        await goBack()
    } catch (error: any) {
        openToast(resolveApiError(error, localize('Could not delete note.')), 'error')
    }
}

const metadataRows = computed(() => {
    const item = note.value

    if (!item) {
        return []
    }

    const sharing = item.share
    let sharingStatusLabel
    if (!sharing.url) {
        sharingStatusLabel = localize('Not shared')
    } else if (sharing.isExpired) {
        sharingStatusLabel = localize('Expired')
    } else {
        sharingStatusLabel = localize('Active')
    }

    return [
        {
            get label() {
                return localize('Note title')
            },
            value: item.title
        },
        {
            get label() {
                return localize('Size')
            },
            value: formatFileSize(item.size)
        },
        {
            get label() {
                return localize('Character count')
            },
            value: Array.from(item.content).length
        },
        {
            get label() {
                return localize('Word count')
            },
            value: item.content.trim() ? item.content.trim().split(/\s+/u).length : 0
        },
        {
            get label() {
                return localize('Created date')
            },
            value: item.created_at ? formatFileTime(item.created_at) : null
        },
        {
            get label() {
                return localize('Modified date')
            },
            value: item.updated_at ? formatFileTime(item.updated_at) : null
        },
        {
            get label() {
                return localize('Folder')
            },
            value: item.folder?.name ?? 'None'
        },
        {
            get label() {
                return localize('Favorite status')
            },
            value: isFavorite.value ? 'Favorited' : localize('Not favorited')
        },
        {
            get label() {
                return localize('Share status')
            },
            value: sharingStatusLabel
        },
        {
            get label() {
                return localize('Password protection')
            },
            value: sharing.hasPassword ? localize('Enabled') : localize('Disabled')
        },
        {
            get label() {
                return localize('Link expiration')
            },
            value: sharing.expiresAt
                ? new Date(sharing.expiresAt).toLocaleString(currentLocaleTag())
                : 'Never'
        }
    ]
})
</script>
