<template>
    <section
        class="share-box-card w-full rounded-3xl border border-divider bg-surface p-4 embedded:border-0
            embedded:bg-transparent embedded:p-0"
        :class="{ embedded }"
    >
        <div
            v-if="!embedded"
            class="share-title mb-3 flex items-center gap-2 text-[0.9rem] font-semibold text-foreground"
        >
            <Icon name="solar:link-bold" />
            {{ $msg('Share') }}
        </div>
        <p
            v-if="isLoading"
            class="share-description m-0 mb-3 block text-xs leading-normal text-muted"
        >
            {{ $msg('Loading share settings...') }}
        </p>
        <div v-else>
            <div
                v-if="state.url"
                class="share-link mb-2 flex gap-2"
            >
                <input
                    class="h-10 w-full min-w-0 flex-1 rounded-md border border-control-border bg-input
                        px-3 py-0 text-sm leading-[inherit] text-content outline-none
                        focus:border-accent disabled:cursor-not-allowed disabled:opacity-60"
                    :value="state.url"
                    type="text"
                    readonly
                />
                <button
                    type="button"
                    class="copy-btn inline-flex min-h-10 w-10 shrink-0 cursor-pointer items-center
                        justify-center gap-2 rounded-md border border-control-border bg-raised p-0
                        text-sm leading-normal font-medium text-content hover:bg-raised
                        hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
                    :title="$msg('Copy link')"
                    :aria-label="$msg('Copy share link')"
                    @click="copyShareLink"
                >
                    <Icon :name="copied ? 'solar:check-circle-bold' : 'solar:copy-bold'" />
                </button>
                <button
                    type="button"
                    class="inline-flex min-h-10 shrink-0 cursor-pointer items-center justify-center
                        gap-2 rounded-md border border-control-border bg-raised px-3 text-sm
                        font-medium text-content hover:text-foreground focus-visible:outline-2
                        focus-visible:outline-offset-2 focus-visible:outline-accent
                        disabled:cursor-not-allowed disabled:opacity-60"
                    :disabled="busy || shareExpired || state.isLimitReached"
                    :aria-expanded="showQrCode && !busy && !shareExpired && !state.isLimitReached"
                    :aria-controls="qrPanelId"
                    @click="showQrCode = !showQrCode"
                >
                    <Icon name="solar:qr-code-linear" />
                    {{ $msg('QR code') }}
                </button>
            </div>
            <p
                class="share-description m-0 mb-3 block text-xs leading-normal text-muted"
            >
                {{
                    shareDescription
                }}
            </p>
            <div
                v-if="showQrCode && state.url && !busy && !shareExpired && !state.isLimitReached"
                :id="qrPanelId"
                class="mb-4"
            >
                <LazyShareQrCode
                    :url="state.url"
                    :item-type="itemType"
                    :has-password="state.hasPassword"
                />
            </div>
            <form
                class="share-settings flex flex-col gap-3"
                @submit.prevent="saveSettings"
            >
                <label
                    class="password-toggle flex cursor-pointer items-center gap-2 text-sm leading-normal
                        text-content"
                >
                    <input
                        class="m-0 size-4 rounded-sm accent-primary disabled:cursor-not-allowed
                            disabled:opacity-60"
                        v-model="passwordEnabled"
                        type="checkbox"
                        :disabled="busy"
                    />
                    <span>
                        {{ $msg('Password protection') }}
                    </span>
                </label>
                <div
                    v-if="passwordEnabled"
                    class="setting-field flex flex-col gap-2"
                >
                    <label
                        class="text-sm leading-normal text-content"
                        :for="`share-password-${itemId}`"
                    >
                        {{
                            state.hasPassword
                                ? $msg('Change password')
                                : $msg('Link password')
                        }}
                    </label>
                    <input
                        class="h-10 w-full min-w-0 rounded-md border border-control-border bg-input px-3
                            py-0 text-sm leading-[inherit] text-content outline-none
                            focus:border-accent disabled:cursor-not-allowed disabled:opacity-60"
                        :id="`share-password-${itemId}`"
                        v-model="password"
                        type="password"
                        autocomplete="new-password"
                        minlength="4"
                        maxlength="128"
                        :required="!state.hasPassword"
                        :disabled="busy"
                        :placeholder="
                            state.hasPassword
                                ? $msg('Leave blank to keep the current password')
                                : $msg('At least 4 characters')
                        "
                    />
                    <span class="setting-help m-0 block text-xs leading-normal text-muted">
                        {{ $msg('The password is verified when opening the link.') }}
                    </span>
                </div>
                <div class="setting-field flex flex-col gap-2">
                    <label
                        class="text-sm leading-normal text-content"
                        :for="`share-expiration-${itemId}`"
                    >
                        {{ $msg('Link expiration') }}
                    </label>
                    <select
                        class="h-10 w-full min-w-0 rounded-md border border-control-border bg-input px-3
                            py-0 text-sm leading-[inherit] text-content outline-none
                            focus:border-accent disabled:cursor-not-allowed disabled:opacity-60"
                        :id="`share-expiration-${itemId}`"
                        v-model="expiration"
                        :disabled="busy"
                    >
                        <option value="never">
                            {{ $msg('Never') }}
                        </option>
                        <option value="1">
                            {{ $msg('1 day') }}
                        </option>
                        <option value="7">
                            {{ $msg('7 days') }}
                        </option>
                        <option value="30">
                            {{ $msg('30 days') }}
                        </option>
                        <option value="custom">
                            {{ $msg('Custom expiration date') }}
                        </option>
                    </select>
                    <input
                        class="h-10 w-full min-w-0 rounded-md border border-control-border bg-input px-3
                            py-0 text-sm leading-[inherit] text-content outline-none
                            focus:border-accent disabled:cursor-not-allowed disabled:opacity-60"
                        v-if="expiration === 'custom'"
                        v-model="customExpiration"
                        type="datetime-local"
                        required
                        :disabled="busy"
                    />
                </div>
                <div class="setting-field flex flex-col gap-2">
                    <label
                        class="text-sm text-content"
                        :for="`share-limit-${itemId}`"
                    >
                        {{ $msg('Download limit') }}
                    </label>
                    <input
                        :id="`share-limit-${itemId}`"
                        v-model="maxDownloads"
                        type="number"
                        min="1"
                        max="1000000"
                        step="1"
                        :placeholder="$msg('Unlimited')"
                        :disabled="busy"
                        class="h-10 w-full min-w-0 rounded-md border border-control-border bg-input px-3
                            text-sm text-content outline-none focus:border-accent disabled:opacity-60"
                    />
                    <div class="flex flex-wrap gap-2">
                        <button
                            type="button"
                            :disabled="busy"
                            class="cursor-pointer text-xs text-accent disabled:opacity-60"
                            @click="maxDownloads = 1"
                        >
                            {{ $msg('One download') }}
                        </button>
                        <button
                            type="button"
                            :disabled="busy"
                            class="cursor-pointer text-xs text-accent disabled:opacity-60"
                            @click="maxDownloads = ''"
                        >
                            {{ $msg('Unlimited') }}
                        </button>
                    </div>
                    <p class="text-xs leading-relaxed text-muted">
                        {{ state.downloadCount ?? 0 }} {{ $msg('downloads started') }}{{
                            state.maxDownloads != null
                                ? $msg('/ {p0} allowed', { p0: state.maxDownloads })
                                : ''
                        }}. Leave blank for unlimited downloads. Previews do not count. Each download start counts, including retries and downloads by you. A folder ZIP counts once; downloading a child separately counts once. The link closes when the limit is reached.
                    </p>
                </div>
                <p
                    v-if="errorMessage"
                    class="share-error m-0 text-[0.8125rem] leading-normal text-danger"
                >
                    {{ $msg(errorMessage || '') }}
                </p>
                <p
                    v-if="savedMessage"
                    class="share-description m-0 mb-3 block text-xs leading-normal text-muted"
                >
                    {{ savedMessage }}
                </p>
                <div class="share-actions flex flex-wrap items-center gap-2">
                    <button
                        type="submit"
                        class="create-share-btn"
                        :disabled="busy"
                    >
                        <Icon name="solar:link-circle-bold" />
                        {{
                            saveButtonLabel
                        }}
                    </button>
                    <button
                        v-if="state.url && allowRemove"
                        type="button"
                        class="remove-share-btn inline-flex min-h-10 cursor-pointer items-center
                            justify-center gap-2 rounded-md border border-danger-border
                            bg-transparent px-3 py-2 text-sm leading-normal font-medium text-danger
                            focus-visible:outline-2 focus-visible:outline-offset-2
                            focus-visible:outline-accent hover:enabled:bg-danger-surface
                            disabled:cursor-not-allowed disabled:opacity-60"
                        :disabled="busy"
                        @click="removeShareLink"
                    >
                        <Icon name="solar:trash-bin-trash-linear" />
                        {{ $msg('Remove Link') }}
                    </button>
                </div>
            </form>
            <ShareStatistics
                v-if="state.url"
                :key="state.url"
                :item-id="itemId"
                :item-type="itemType"
            />
        </div>
        <button
            v-if="errorMessage && isLoading === false && loadFailed"
            type="button"
            class="create-share-btn"
            @click="loadShareLink"
        >
            {{ $msg('Try again') }}
        </button>
    </section>
</template>

<script setup lang="ts">
import { emptyShareState, type ShareState } from '~~/shared/types/share'

const props = withDefaults(
    defineProps<{
        itemId: string
        itemType: 'file' | 'folder' | 'note'
        initialState?: ShareState
        embedded?: boolean
        allowRemove?: boolean
    }>(),
    {
        embedded: false,
        allowRemove: true
    }
)

const emit = defineEmits<{
    changed: [state: ShareState]
    'saving-change': [saving: boolean]
}>()
const { openToast } = useToast()
const state = ref<ShareState>(emptyShareState())
const passwordEnabled = ref(false)
const password = ref('')
const maxDownloads = ref<number | string>('')
const expiration = ref('never')
const customExpiration = ref('')
const isLoading = ref(false)
const isSaving = ref(false)
const copied = ref(false)
const showQrCode = ref(false)
const qrPanelId = useId()
const now = ref(Date.now())
const errorMessage = ref('')
const savedMessage = ref('')
const loadFailed = ref(false)

const busy = computed(() => {
    return isLoading.value || isSaving.value || loadFailed.value
})
const shareExpired = computed(() => {
    return (
        state.value.isExpired ||
        Boolean(state.value.expiresAt && new Date(state.value.expiresAt).getTime() <= now.value)
    )
})

watch(isSaving, value => {
    return emit('saving-change', value)
})

let requestId = 0
let copyTimer: ReturnType<typeof setTimeout> | undefined
let expirationTimer: ReturnType<typeof setInterval> | undefined

const localDate = (iso: string) => {
    const date = new Date(iso)

    return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}

const applyState = (value: ShareState) => {
    if (value.url !== state.value.url) {
        showQrCode.value = false
    }
    now.value = Date.now()
    state.value = {
        ...value
    }
    passwordEnabled.value = value.hasPassword
    password.value = ''
    maxDownloads.value = value.maxDownloads ?? ''
    expiration.value = value.expiresAt ? 'custom' : 'never'
    customExpiration.value = value.expiresAt ? localDate(value.expiresAt) : ''
    copied.value = false
    emit('changed', {
        ...value
    })
}

const loadShareLink = async () => {
    const id = ++requestId
    isLoading.value = true
    loadFailed.value = false
    errorMessage.value = ''

    try {
        const value = await $fetch<ShareState>('/api/shared', {
            query: {
                itemId: props.itemId,
                itemType: props.itemType
            }
        })

        if (id === requestId) {
            applyState(value)
        }
    } catch (err: any) {
        if (id === requestId) {
            errorMessage.value = resolveApiError(err, localize('Could not load share settings.'))
            loadFailed.value = true
        }
    } finally {
        if (id === requestId) {
            isLoading.value = false
        }
    }
}

const settingsPayload = () => {
    let passwordAction
    if (passwordEnabled.value) {
        if (password.value) {
            passwordAction = 'set'
        } else {
            passwordAction = 'keep'
        }
    } else {
        passwordAction = 'remove'
    }

    if (passwordEnabled.value && !state.value.hasPassword && !password.value) {
        throw new Error(localize('Enter a password with at least 4 characters.'))
    }

    if (
        passwordEnabled.value &&
        password.value &&
        (password.value.length < 4 || password.value.length > 128)
    ) {
        throw new Error(localize('Password must contain 4–128 characters.'))
    }

    let expiresAt: string | null = null

    if (expiration.value === 'custom') {
        if (!customExpiration.value) {
            throw new Error(localize('Select an expiration date.'))
        }

        expiresAt =
            state.value.expiresAt && localDate(state.value.expiresAt) === customExpiration.value
                ? state.value.expiresAt
                : new Date(customExpiration.value).toISOString()
    } else if (expiration.value !== 'never') {
        expiresAt = new Date(Date.now() + Number(expiration.value) * 86400000).toISOString()
    }

    if (
        expiresAt &&
        expiresAt !== state.value.expiresAt &&
        new Date(expiresAt).getTime() <= Date.now()
    ) {
        throw new Error(localize('Expiration must be in the future.'))
    }

    const limit = maxDownloads.value === '' ? null : Number(maxDownloads.value)
    if (limit !== null && (!Number.isSafeInteger(limit) || limit < 1 || limit > 1000000)) {
        throw new Error(localize('Download limit must be between 1 and 1,000,000.'))
    }

    return {
        maxDownloads: limit,
        passwordAction,
        ...(passwordAction === 'set'
            ? {
                  password: password.value
              }
            : {}),
        expiresAt
    }
}

const saveSettings = async () => {
    if (busy.value) {
        return
    }

    errorMessage.value = ''
    savedMessage.value = ''
    let settings

    try {
        settings = settingsPayload()
    } catch (err: any) {
        errorMessage.value = err.message

        return
    }

    const id = ++requestId
    isSaving.value = true

    try {
        const value = state.value.url
            ? await $fetch<ShareState>(
                  `/api/shared/items/${props.itemType}/${encodeURIComponent(props.itemId)}`,
                  {
                      method: 'PATCH',
                      body: settings
                  }
              )
            : await $fetch<ShareState>('/api/shared', {
                  method: 'POST',
                  body: {
                      itemId: props.itemId,
                      itemType: props.itemType,
                      ...settings
                  }
              })

        if (id !== requestId) {
            return
        }

        applyState(value)
        savedMessage.value = localize('Share settings saved.')
        openToast(savedMessage.value, 'success', {
            notification: {
                get title() {
                    return localize('Sharing updated')
                },
                category: 'sharing',
                href: '/shared'
            }
        })
    } catch (err: any) {
        if (id === requestId) {
            errorMessage.value = resolveApiError(err, localize('Could not save share settings.'))
        }
    } finally {
        if (id === requestId) {
            isSaving.value = false
        }
    }
}

const removeShareLink = async () => {
    if (busy.value) {
        return
    }

    const id = ++requestId
    isSaving.value = true
    errorMessage.value = ''
    savedMessage.value = ''

    try {
        await $fetch(`/api/shared/items/${props.itemType}/${encodeURIComponent(props.itemId)}`, {
            method: 'DELETE'
        })

        if (id !== requestId) {
            return
        }

        applyState(emptyShareState())
        openToast(localize('Share link removed successfully.'), 'success', {
            notification: {
                get title() {
                    return localize('Share link removed')
                },
                category: 'sharing',
                href: '/shared'
            }
        })
    } catch (err: any) {
        if (id === requestId) {
            errorMessage.value = resolveApiError(err, localize('Could not remove share link.'))
        }
    } finally {
        if (id === requestId) {
            isSaving.value = false
        }
    }
}

const copyShareLink = async () => {
    if (!state.value.url) {
        return
    }

    try {
        await navigator.clipboard.writeText(state.value.url)
        copied.value = true
        clearTimeout(copyTimer)
        copyTimer = setTimeout(() => {
            copied.value = false
        }, 1500)
        openToast(localize('Share link copied.'), 'success')
    } catch {
        openToast(localize('Could not copy share link.'), 'error')
    }
}

watch(
    () => {
        return [props.itemId, props.itemType]
    },
    () => {
        requestId++
        isSaving.value = false
        errorMessage.value = ''
        savedMessage.value = ''
        showQrCode.value = false
        state.value = emptyShareState()
        isLoading.value = false

        if (props.initialState !== undefined) {
            applyState(props.initialState)
        } else {
            loadShareLink()
        }
    },
    {
        immediate: true
    }
)

onMounted(() => {
    expirationTimer = setInterval(() => {
        now.value = Date.now()
    }, 1000)
})

onBeforeUnmount(() => {
    requestId++
    clearTimeout(copyTimer)
    clearInterval(expirationTimer)
})

const shareDescription = computed(() => {
    if (state.value.url) {
        if (state.value.isLimitReached) {
            return localize(
                'Download limit reached. Increase or remove the limit to reopen this link.'
            )
        }
        if (shareExpired.value) {
            return localize('This link has expired.')
        }
        return localize('Share this link to give access to this item.')
    }
    return localize('Create a share link for this item.')
})

const saveButtonLabel = computed(() => {
    if (isSaving.value) {
        return localize('Saving...')
    }
    if (state.value.url) {
        return localize('Save settings')
    }
    return localize('Create Link')
})
</script>

<style scoped>
@reference "~/assets/css/tailwind.css";

@layer components {
    .create-share-btn {
        @apply inline-flex min-h-10 items-center justify-center gap-2 px-3 py-2;
        @apply cursor-pointer rounded-md bg-primary text-sm leading-normal font-medium text-on-primary;
        @apply border border-primary hover:enabled:bg-primary/85 disabled:opacity-60;
        @apply focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed;
        @apply focus-visible:outline-offset-2;
    }
}
</style>
