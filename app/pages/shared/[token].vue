<template>
    <div
        class="shared-page public-share-page flex h-dvh min-h-0 w-full flex-col overflow-hidden
            bg-canvas p-3 text-foreground max-mobile:p-[0.6rem]"
    >
        <div
            v-if="passwordRequired"
            class="shared-error flex min-h-0 min-w-0 flex-1 basis-0 items-center justify-center p-4
                short-screen:p-0 has-unlock:overflow-y-auto"
        >
            <form
                class="shared-error-card share-unlock my-auto flex w-full max-w-108 shrink-0 flex-col
                    items-center gap-4 rounded-3xl border border-divider bg-surface
                    p-[clamp(1.25rem,_4vw,_2.5rem)] text-center text-accent short-screen:gap-[0.6rem]
                    short-screen:p-4"
                @submit.prevent="unlockShare"
            >
                <Icon

                    name="solar:lock-keyhole-linear"
                    size="2.75rem"
                />
                <h1
                    class="m-0 text-[clamp(1.2rem,_3vw,_1.5rem)] leading-[1.35] font-semibold
                        wrap-anywhere text-foreground"
                >
                    {{ $msg('Password Protected') }}
                </h1>
                <p
                    v-if="lockedFileName"
                    class="locked-filename m-0 w-full max-w-84 text-[0.85rem] leading-[1.7] font-medium
                        wrap-anywhere text-content"
                    :title="lockedFileName"
                >
                    {{ lockedFileName }}
                </p>
                <p class="m-0 max-w-84 text-[0.85rem] leading-[1.7] text-muted">
                    {{
                        passwordDescription
                    }}
                </p>
                <label
                    class="w-full text-left text-sm leading-[inherit] text-content"
                    for="public-share-password"
                >
                    {{ $msg('Password') }}
                </label>
                <div class="unlock-password-field relative w-full">
                    <input
                        class="h-11 w-full rounded-md border border-control-border bg-input px-3 py-0
                            pr-11 text-sm leading-[inherit] text-foreground outline-none
                            focus:border-accent"
                        id="public-share-password"
                        v-model="sharePassword"
                        :type="showPassword ? 'text' : 'password'"
                        :placeholder="$msg('Enter password')"
                        autocomplete="current-password"
                        required
                        maxlength="128"
                        :disabled="unlocking"
                        @input="unlockError = ''"
                    />
                    <button
                        type="button"
                        class="password-visibility absolute top-0 right-0 flex size-11 cursor-pointer
                            items-center justify-center rounded-md border-0 bg-transparent p-0
                            text-muted hover:text-foreground focus-visible:outline-2
                            focus-visible:-outline-offset-2 focus-visible:outline-accent
                            disabled:cursor-wait disabled:opacity-65"
                        :title="showPassword ? $msg('Hide password') : $msg('Show password')"
                        :disabled="unlocking"
                        @click="showPassword = !showPassword"
                    >
                        <Icon

                            :name="showPassword ? 'solar:eye-closed-linear' : 'solar:eye-linear'"
                            size="1.2rem"
                        />
                    </button>
                </div>
                <p
                    v-if="unlockError"
                    id="unlock-error"
                    class="unlock-error m-0 max-w-84 text-[0.85rem] leading-[1.7] text-danger"
                >
                    {{ $msg(unlockError || '') }}
                </p>
                <button
                    type="submit"
                    class="download-btn mt-1"
                    :disabled="unlocking || !sharePassword"
                >
                    {{
                        unlockButtonLabel
                    }}
                </button>
            </form>
        </div>
        <div
            v-else-if="error"
            class="shared-error flex min-h-0 min-w-0 flex-1 basis-0 items-center justify-center p-4
                short-screen:p-0 has-unlock:overflow-y-auto"
        >
            <div
                class="shared-error-card flex w-full max-w-108 flex-col items-center gap-4 rounded-3xl
                    border border-divider bg-surface p-[clamp(1.25rem,_4vw,_2.5rem)] text-center
                    short-screen:gap-[0.6rem] short-screen:p-4"
            >
                <div
                    class="shared-error-icon flex size-22 items-center justify-center rounded-md border
                        border-accent/25 bg-accent/12 text-accent short-screen:h-16 short-screen:w-16"
                >
                    <Icon

                        :name="error.statusCode === 404
                                ? 'solar:link-broken-linear'
                                : 'solar:danger-circle-linear'"
                        size="2.75rem"
                    />
                </div>
                <span
                    class="shared-error-code rounded-md border border-accent/25 bg-accent/12 px-3
                        py-[0.35rem] text-xs leading-[inherit] font-semibold tracking-[0.08em]
                        text-accent"
                >
                    {{ error.statusCode || $msg('Error') }}
                </span>
                <h1
                    class="m-0 text-[clamp(1.2rem,_3vw,_1.5rem)] leading-[1.35] font-semibold
                        wrap-anywhere text-foreground"
                >
                    {{
                        errorTitle
                    }}
                </h1>
                <p class="m-0 max-w-84 text-[0.85rem] leading-[1.7] text-muted">
                    {{
                        error.statusCode === 404 || error.statusCode === 410
                            ? $msg(
                                  'This link may be invalid or no longer available. Ask the sender for a new link.'
                              )
                            : $msg(
                                  'Something went wrong while opening this link. Please try again in a moment.'
                              )
                    }}
                </p>
            </div>
        </div>
        <template v-else-if="sharedItem">
            <div
                v-if="sharedItem.type === 'file'"
                class="shared-content flex min-h-0 min-w-0 flex-1 basis-0 overflow-hidden rounded-3xl
                    border border-divider bg-surface media-content:items-center
                    media-content:justify-center media-content:bg-[#0d0d10] image-content:border-0
                    image-content:bg-transparent text-content:block text-content:overflow-auto
                    text-content:overscroll-contain text-content:px-[1.2rem] text-content:py-4
                    text-content:wrap-anywhere"
                :class="
                    {
                        'media-content': isImage || isPdf || isVideo,
                        'image-content': isImage,
                        'text-content': isText
                    }
                "
            >
                <div
                    v-if="isImage"
                    ref="imageStage"
                    class="image-stage relative flex size-full min-h-0 min-w-0 items-center
                        justify-center expanded:fixed expanded:inset-0 expanded:z-2000 expanded:h-dvh
                        expanded:w-full expanded:overflow-hidden expanded:bg-canvas
                        expanded:p-[clamp(0.5rem,_1.5vmin,_1rem)] fullscreen:h-dvh fullscreen:w-full
                        fullscreen:overflow-hidden fullscreen:bg-canvas
                        fullscreen:p-[clamp(0.5rem,_1.5vmin,_1rem)]"
                    :class="{ 'is-expanded': isImageExpanded }"
                >
                    <img
                        class="image-preview block size-full min-h-0 min-w-0 rounded-3xl object-contain
                            object-center"
                        :src="`/api/shared/${token}/preview`"
                        :alt="sharedItem.item.name"
                    />
                    <button
                        type="button"
                        class="image-fullscreen-btn absolute right-4 bottom-4 flex size-[2.6rem]
                            cursor-pointer items-center justify-center rounded-md border
                            border-control-border bg-control p-0 text-content transition-colors
                            duration-200 hover:bg-divider hover:text-foreground
                            focus-visible:outline-2 focus-visible:outline-offset-2
                            focus-visible:outline-accent"
                        :title="
                            isImageFullscreen
                                ? $msg('Exit fullscreen')
                                : $msg('View fullscreen')
                        "
                        @click="toggleImageFullscreen"
                    >
                        <Icon

                            :name="
                                isImageFullscreen
                                    ? 'solar:quit-full-screen-linear'
                                    : 'solar:full-screen-linear'
                            "
                            size="1.2rem"
                        />
                    </button>
                </div>
                <template v-else-if="isText">
                    <div
                        v-if="textPreviewError"
                        class="error-message min-h-0 overflow-auto p-4 text-[0.9rem] wrap-anywhere
                            text-danger"
                    >
                        {{ $msg('Text preview could not be loaded.') }}
                    </div>
                    <pre
                        v-else
                        class="m-0 font-mono text-[0.9rem] leading-[1.7] break-words whitespace-pre-wrap
                            text-preview"
                        >{{ textContent }}</pre
                    >
                </template>
                <iframe
                    v-else-if="isPdf"
                    class="pdf-preview block size-full min-h-0 min-w-0 border-0"
                    :src="`/api/shared/${token}/preview`"
                    :title="itemName"
                />
                <video
                    v-else-if="isVideo"
                    class="video-preview block size-full min-h-0 min-w-0 bg-black object-contain
                        object-center"
                    :src="`/api/shared/${token}/preview`"
                    controls
                    autoplay
                    muted
                    playsinline
                    preload="auto"
                />
                <div
                    v-else
                    class="download-message flex min-h-0 w-full min-w-0 flex-col items-center
                        justify-center gap-4 p-6 text-center max-mobile:gap-[0.85rem] max-mobile:px-4
                        max-mobile:py-5 short-screen:grid
                        short-screen:grid-cols-[3.5rem_minmax(0,_28rem)] short-screen:content-center
                        short-screen:justify-items-start short-screen:gap-[0.4rem_1rem]
                        short-screen:p-3 short-screen:text-left"
                >
                    <div
                        class="download-icon flex size-26 flex-none items-center justify-center
                            rounded-md border border-accent/25 bg-accent/12 text-accent
                            max-mobile:h-22 max-mobile:w-22 short-screen:col-start-1
                            short-screen:row-span-4 short-screen:row-start-1 short-screen:h-14
                            short-screen:w-14 short-screen:self-center"
                    >
                        <Icon
                            class="short-screen:text-3xl! short-screen:leading-[inherit]!"
                            name="solar:file-bold"
                            size="3rem"
                        />
                    </div>
                    <h2
                        class="m-0 mt-1 line-clamp-2 w-full max-w-136 shrink-0 overflow-hidden
                            text-[clamp(1.1rem,_2.5vw,_1.5rem)] leading-[1.4] font-semibold
                            wrap-anywhere text-foreground short-screen:col-start-2 short-screen:m-0
                            short-screen:text-[1.1rem]"
                        :title="itemName"
                    >
                        {{ itemName }}
                    </h2>
                    <div
                        class="download-status inline-flex flex-none items-center gap-2 rounded-md
                            border border-accent/25 bg-accent/12 px-3 py-[0.45rem] text-xs
                            leading-[1.4] font-medium text-accent short-screen:col-start-2"
                    >
                        <span
                            class="status-dot size-[0.4rem] flex-none rounded-full bg-accent
                                shadow-[0_0_0_3px_#8b7cff1a]"
                        />
                        {{
                            downloadedToken === token
                                ? $msg('Download started')
                                : $msg('Starting download...')
                        }}
                    </div>
                    <p
                        class="m-0 max-w-112 shrink-0 text-[0.85rem] leading-[1.6] text-muted
                            short-screen:col-start-2 short-screen:text-[0.8rem]
                            short-screen:leading-normal"
                    >
                        {{ $msg('Your file will download automatically.') }}<br  />
                        {{ $msg("If it hasn't started, use the button below.") }}
                    </p>
                    <button
                        type="button"
                        class="download-btn mt-1"
                        :disabled="isDownloading"
                        @click="manualDownload"
                    >
                        <Icon

                            name="solar:download-linear"
                            size="1.2rem"
                        />
                        {{ $msg('Download File') }}
                    </button>
                </div>
            </div>
            <div
                v-else-if="sharedItem.type === 'note'"
                class="shared-content block min-h-0 min-w-0 flex-1 basis-0 overflow-auto
                    overscroll-contain rounded-3xl border border-divider bg-surface px-[1.2rem] py-4
                    wrap-anywhere text-content"
            >
                <div
                    class="shared-note-heading mb-4 flex flex-wrap items-center justify-between gap-3"
                >
                    <h1 class="m-0 text-[1.1rem] wrap-anywhere">
                        {{ sharedItem.item.title }}
                    </h1>
                    <a
                        class="download-btn m-0 no-underline"
                        :href="downloadUrl"
                    >
                        {{ $msg('Download Note') }}
                    </a>
                </div>
                <MarkdownContent :content="sharedItem.item.content" />
            </div>
            <div
                v-else-if="sharedItem.type === 'folder'"
                class="shared-content shared-folder-content flex min-h-0 min-w-0 flex-1 basis-0
                    overflow-hidden rounded-3xl border border-divider bg-surface"
            >
                <SharedFolderContents

                    :key="token"
                    :token="token"
                    :root-id="sharedItem.item.id"
                    :root-name="sharedItem.item.name"
                    @access-error="refresh()"
                />
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { useEventListener, useFullscreen } from '@vueuse/core'
import { createShareMetadata } from '~/utils/shareMetadata'

const route = useRoute()

const token = computed(() => {
    return route.params.token as string
})

interface SharedResponse {
    type: 'file' | 'folder' | 'note'
    isPasswordProtected: boolean
    sharedBy: string
    item: any
}

const sharedUrl = computed(() => {
    return `/api/shared/${token.value}`
})

const { data: sharedItem, error, refresh } = await useFetch<SharedResponse>(sharedUrl)

interface PasswordChallenge {
    passwordRequired?: boolean
    fileName?: string | null
    itemName?: string | null
    itemType?: 'file' | 'folder' | 'note'
}

const passwordChallenge = computed<PasswordChallenge>(() => {
    return (
        (
            error.value?.data as
                | {
                      data?: PasswordChallenge
                  }
                | undefined
        )?.data ?? {}
    )
})

const passwordRequired = computed(() => {
    return error.value?.statusCode === 401 && passwordChallenge.value.passwordRequired === true
})

const lockedFileName = computed(() => {
    return passwordRequired.value
        ? passwordChallenge.value.itemName || passwordChallenge.value.fileName || ''
        : ''
})

const requestOrigin = useRequestURL().origin
const socialMetadata = computed(() => {
    return createShareMetadata({
        origin: requestOrigin,
        token: token.value,
        share: sharedItem.value,
        passwordRequired: passwordRequired.value,
        protectedName: lockedFileName.value,
        protectedType: passwordChallenge.value.itemType,
        unavailable: Boolean(error.value && !passwordRequired.value)
    })
})

useSeoMeta({
    title: () => {
        return socialMetadata.value.title
    },
    description: () => {
        return socialMetadata.value.description
    },
    ogTitle: () => {
        return socialMetadata.value.title
    },
    ogDescription: () => {
        return socialMetadata.value.description
    },
    ogSiteName: 'FileJet',
    ogType: 'website',
    ogUrl: () => {
        return socialMetadata.value.url
    },
    ogImage: () => {
        return socialMetadata.value.image
    },
    ogImageType: () => {
        return socialMetadata.value.imageType
    },
    ogImageAlt: () => {
        return socialMetadata.value.imageAlt
    },
    twitterCard: () => {
        return socialMetadata.value.card
    },
    twitterTitle: () => {
        return socialMetadata.value.title
    },
    twitterDescription: () => {
        return socialMetadata.value.description
    },
    twitterImage: () => {
        return socialMetadata.value.image
    },
    twitterImageAlt: () => {
        return socialMetadata.value.imageAlt
    },
    robots: 'noindex, nofollow, noarchive',
    themeColor: '#8b7cff'
})
useHead(() => {
    return {
        link: [
            {
                rel: 'canonical',
                href: socialMetadata.value.url
            }
        ]
    }
})
if (import.meta.server) {
    useResponseHeader('Cache-Control').value = 'private, no-store'
}

const sharePassword = ref('')
const showPassword = ref(false)
const unlocking = ref(false)
const unlockError = ref('')

const unlockShare = async () => {
    if (unlocking.value || !sharePassword.value) {
        return
    }

    unlocking.value = true
    unlockError.value = ''

    try {
        await $fetch(`/api/shared/${encodeURIComponent(token.value)}/unlock`, {
            method: 'POST',
            body: {
                password: sharePassword.value
            }
        })
        sharePassword.value = ''
        showPassword.value = false
        await refresh()

        if (error.value?.statusCode === 401) {
            unlockError.value = localize('Access could not be verified. Please try again.')
        }
    } catch (err: any) {
        const status = err?.statusCode || err?.status || err?.response?.status
        if (status === 401) {
            unlockError.value = localize('Incorrect password. Please try again.')
        } else if (status === 429) {
            unlockError.value = localize('Too many attempts. Please try again later.')
        } else {
            unlockError.value = resolveApiError(
                err,
                localize('Unable to unlock this file. Please try again.')
            )
        }

        if (status === 410 || status === 404 || status === 409) {
            await refresh()
        }
    } finally {
        unlocking.value = false
    }
}

watch(token, () => {
    sharePassword.value = ''
    showPassword.value = false
    unlockError.value = ''
})

const isImage = computed(() => {
    return (
        sharedItem.value?.type === 'file' && sharedItem.value.item.mime_type?.startsWith('image/')
    )
})

const imageStage = ref<HTMLElement | null>(null)
const isImageExpanded = ref(false)

const {
    isSupported: supportsFullscreen,
    isFullscreen,
    toggle: toggleFullscreen
} = useFullscreen(imageStage, {
    autoExit: true
})

const isImageFullscreen = computed(() => {
    return isFullscreen.value || isImageExpanded.value
})

const toggleImageFullscreen = async () => {
    if (isImageExpanded.value) {
        isImageExpanded.value = false

        return
    }

    if (!supportsFullscreen.value) {
        isImageExpanded.value = true

        return
    }

    try {
        await toggleFullscreen()
    } catch {
        if (!isFullscreen.value) {
            isImageExpanded.value = true
        }
    }
}

useEventListener('keydown', (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
        isImageExpanded.value = false
    }
})

const isText = computed(() => {
    return sharedItem.value?.type === 'file' && sharedItem.value.item.mime_type?.startsWith('text/')
})

const isPdf = computed(() => {
    return (
        sharedItem.value?.type === 'file' && sharedItem.value.item.mime_type === 'application/pdf'
    )
})

const isVideo = computed(() => {
    return (
        sharedItem.value?.type === 'file' && sharedItem.value.item.mime_type?.startsWith('video/')
    )
})

const itemName = computed(() => {
    if (!sharedItem.value) {
        return ''
    }

    if (sharedItem.value.type === 'note') {
        return sharedItem.value.item.title
    }

    return sharedItem.value.item.original_name || sharedItem.value.item.name
})

const isDownloadOnly = computed(() => {
    return (
        sharedItem.value?.type === 'file' &&
        !isImage.value &&
        !isText.value &&
        !isPdf.value &&
        !isVideo.value
    )
})

const downloadUrl = computed(() => {
    return `/api/shared/${token.value}/download`
})

const isDownloading = ref(false)
const downloadError = ref(false)
const downloadedToken = ref<string | null>(null)

const autoDownload = () => {
    if (!import.meta.client) {
        return
    }

    if (!isDownloadOnly.value) {
        return
    }

    if (isDownloading.value) {
        return
    }

    if (downloadedToken.value === token.value) {
        return
    }

    isDownloading.value = true
    downloadError.value = false
    downloadedToken.value = token.value

    const link = document.createElement('a')

    link.href = downloadUrl.value
    link.download = itemName.value

    document.body.appendChild(link)
    link.click()
    link.remove()

    isDownloading.value = false
}

watch(
    [token, isDownloadOnly],
    () => {
        if (isDownloadOnly.value) {
            autoDownload()
        }
    },
    {
        immediate: true
    }
)

const manualDownload = () => {
    downloadedToken.value = null
    autoDownload()
}

const textContent = ref('')
const textPreviewError = ref(false)

const loadTextPreview = async () => {
    textContent.value = ''
    textPreviewError.value = false

    if (!isText.value) {
        return
    }

    try {
        textContent.value = await $fetch<string>(`/api/shared/${token.value}/preview`)
    } catch {
        textPreviewError.value = true
    }
}

watch(
    [token, isText],
    () => {
        loadTextPreview()
    },
    {
        immediate: true
    }
)
const recordedViews = new Set<string>()
onMounted(() => {
    watch(
        sharedItem,
        item => {
            if (!item || recordedViews.has(token.value)) {
                return
            }
            const value = token.value
            recordedViews.add(value)
            void $fetch<{
                success: boolean
            }>(`/api/shared/${encodeURIComponent(value)}/view`, {
                method: 'POST'
            }).catch(() => {
                return recordedViews.delete(value)
            })
        },
        {
            immediate: true
        }
    )
})

const passwordDescription = computed(() => {
    if (passwordChallenge.value.itemType === 'folder') {
        return localize('This folder is protected by a password.')
    }
    if (passwordChallenge.value.itemType === 'note') {
        return localize('This note is protected by a password.')
    }
    return localize('This file is protected by a password.')
})

const unlockButtonLabel = computed(() => {
    if (unlocking.value) {
        return localize('Unlocking...')
    }
    if (passwordChallenge.value.itemType === 'folder') {
        return localize('Unlock Folder')
    }
    if (passwordChallenge.value.itemType === 'note') {
        return localize('Unlock Note')
    }
    return localize('Unlock File')
})

const errorTitle = computed(() => {
    const statusCode = error.value?.statusCode

    if (statusCode === 410) {
        return localize('Link Unavailable')
    }
    if (statusCode === 403 || statusCode === 401) {
        return localize('Access Denied')
    }
    if (statusCode === 404) {
        return localize('Shared item not found')
    }
    return localize('Unable to load shared item')
})
</script>

<style scoped>
@reference "~/assets/css/tailwind.css";

@layer components {
    .download-btn {
        @apply inline-flex flex-none items-center justify-center gap-[0.65rem] px-[1.4rem] py-[0.8rem];
        @apply rounded-md border border-primary bg-primary text-[0.9rem] font-semibold text-on-primary;
        @apply cursor-pointer transition-colors duration-200 hover:border-accent hover:bg-primary/85;
        @apply focus-visible:outline-2 focus-visible:outline-accent;
        @apply focus-visible:outline-offset-4 disabled:cursor-wait disabled:opacity-65;
        @apply short-screen:col-start-2 short-screen:mt-0 short-screen:px-[1.1rem] short-screen:py-[0.65rem];
    }
}
</style>
