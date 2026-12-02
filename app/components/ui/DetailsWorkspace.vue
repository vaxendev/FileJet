<template>
    <div
        class="file-page grid size-full min-h-0 min-w-0 grid-cols-[minmax(0,_1fr)_27rem] gap-4
            max-preview:h-auto max-preview:min-h-full max-preview:grid-cols-1
            details-middle:grid-cols-[minmax(0,_1fr)_22rem] details-middle:gap-3"
    >
        <DetailsMobileBar
            :title="title"
            :item-type="itemType"
            :is-favorite="isFavorite"
            :busy="busy"
            :inert="mobilePanelOpen"
            @back="$emit('back')"
            @select="selectMobileTab"
            @download="$emit('download')"
            @favorite="$emit('favorite')"
            @delete="$emit('delete')"
        >
            <template
                v-if="$slots['mobile-actions']"
                #actions
            >
                <slot name="mobile-actions"
                />
            </template>
        </DetailsMobileBar>
        <section
            :inert="mobilePanelOpen"
            class="file-workspace flex min-h-0 min-w-0 flex-col gap-3"
        >
            <div
                class="preview-card flex min-h-0 flex-1 overflow-hidden rounded-3xl border
                    border-divider bg-surface max-preview:h-144 max-preview:flex-none max-phone:h-96"
            >
                <slot />
            </div>
        </section>
        <DetailsActionPanel
            v-model="mobilePanelOpen"
            :title="title"
            class="file-panel flex min-h-0 min-w-0 flex-col gap-3 overflow-y-auto overscroll-contain
                max-preview:overflow-visible"
        >
            <section
                class="file-information flex min-w-0 flex-none flex-col gap-3 rounded-3xl border
                    border-divider bg-surface p-3.5 max-preview:flex-none max-phone:p-3"
            >
                <div class="file-heading flex items-start gap-3">
                    <div class="file-heading-text min-w-0 flex-1">
                        <h1
                            class="m-0 text-xl leading-[1.35] font-semibold wrap-anywhere
                                text-foreground"
                        >
                            {{ title }}
                        </h1>
                        <p
                            class="file-summary m-0 mt-1.5 flex flex-wrap items-center gap-1.5
                                text-[0.8125rem] leading-normal text-muted"
                        >
                            {{ summary }}
                        </p>
                    </div>
                    <button
                        type="button"
                        class="close-details grid size-7 shrink-0 cursor-pointer place-items-center
                            rounded-lg border-0 bg-transparent p-0 text-content hover:bg-divider
                            hover:text-foreground focus-visible:outline-2
                            focus-visible:outline-offset-2 focus-visible:outline-accent"
                        @click="$emit('back')"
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
                        class="action-button download-button border-primary bg-primary px-3.5 py-2
                            text-on-primary hover:enabled:border-primary hover:enabled:bg-primary/85
                            hover:enabled:text-on-primary max-phone:col-span-full"
                        :disabled="busy"
                        @click="$emit('download')"
                    >
                        <Icon
                            name="solar:download-linear"
                            size="1.25rem"
                        />
                        {{ $msg('Download') }}
                    </button>
                    <button
                        type="button"
                        class="action-button icon-action w-13 border-control-border bg-control p-0
                            text-content hover:enabled:border-hover-border hover:enabled:bg-divider
                            hover:enabled:text-foreground max-phone:w-full favorite:text-accent"
                        :class="{ 'is-favorite': isFavorite }"
                        :disabled="busy"
                        @click="$emit('favorite')"
                    >
                        <Icon
                            :name="isFavorite ? 'solar:star-bold' : 'solar:star-linear'"
                            size="1.25rem"
                        />
                    </button>
                    <button
                        type="button"
                        class="action-button icon-action w-13 border-control-border bg-control p-0
                            text-content hover:enabled:border-hover-border hover:enabled:bg-divider
                            hover:enabled:text-foreground max-phone:w-full"
                        :disabled="busy"
                        @click="$emit('rename')"
                    >
                        <Icon
                            name="solar:pen-linear"
                            size="1.25rem"
                        />
                    </button>
                    <button
                        type="button"
                        class="action-button icon-action delete-button w-13 border-danger-border
                            bg-danger-surface p-0 text-danger hover:enabled:border-danger-border
                            hover:enabled:bg-danger-surface hover:enabled:text-danger-hover
                            max-phone:w-full"
                        :disabled="busy"
                        @click="$emit('delete')"
                    >
                        <Icon
                            name="solar:trash-bin-trash-linear"
                            size="1.25rem"
                        />
                    </button>
                </div>
                <div
                    class="detail-tabs grid grid-cols-3 gap-1 rounded-lg border border-divider bg-input
                        p-0.75"
                    @keydown="navigateTabs"
                >
                    <button
                        class="min-h-8 cursor-pointer rounded-sm border-0 bg-transparent px-2 py-1.5
                            text-sm leading-normal font-medium text-muted hover:text-foreground
                            focus-visible:outline-2 focus-visible:outline-offset-2
                            focus-visible:outline-accent disabled:cursor-wait is-active:bg-raised
                            is-active:font-semibold is-active:text-foreground"
                        v-for="tab in tabs"
                        :id="itemType + '-' + tab + '-tab'"
                        :key="tab"
                        type="button"
                        :tabindex="activeTab === tab ? 0 : -1"
                        :class="{ active: activeTab === tab }"
                        :disabled="busy"
                        @click="activeTab = tab"
                    >
                            {{ tab.charAt(0).toUpperCase() + tab.slice(1) }}
                    </button>
                </div>
                <div
                    v-show="activeTab === 'details'"
                    :id="itemType + '-details-panel'"
                    class="tab-panel min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-accent"
                    tabindex="0"
                >
                    <dl class="file-metadata m-0 overflow-hidden rounded-md border border-divider">
                        <div
                            v-for="row in metadata"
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
                                {{ row.value ?? $msg('Unavailable') }}
                            </dd>
                        </div>
                    </dl>
                </div>
                <div
                    v-show="activeTab === 'edit'"
                    :id="itemType + '-edit-panel'"
                    class="tab-panel min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-accent"
                    tabindex="0"
                >
                    <slot name="edit" />
                    <ItemTagsEditor
                        embedded
                        :item-id="itemId"
                        :item-type="itemType"
                        :tags="tags"
                        @changed="$emit('tagsChanged', $event)"
                    />
                </div>
                <div
                    v-show="activeTab === 'share'"
                    :id="itemType + '-share-panel'"
                    class="tab-panel min-w-0 focus-visible:outline-2 focus-visible:outline-offset-2
                        focus-visible:outline-accent"
                    tabindex="0"
                >
                    <ShareBox
                        :item-id="itemId"
                        :item-type="itemType"
                        :initial-state="share"
                        embedded
                        @changed="$emit('shareChanged', $event)"
                    />
                </div>
            </section>
            <slot name="extra" />
        </DetailsActionPanel>
    </div>
</template>

<script setup lang="ts">
import type { ShareState } from '~~/shared/types/share'

const props = defineProps<{
    tags?: string[]
    title: string
    summary: string
    itemId: string
    itemType: 'note' | 'folder'
    metadata: {
        label: string
        value: string | number | null
    }[]
    share: ShareState
    isFavorite: boolean
    busy: boolean
}>()

const activeTab = defineModel<'details' | 'edit' | 'share'>({
    default: 'details'
})
const tabs = ['details', 'edit', 'share'] as const
const mobilePanelOpen = ref(false)
defineExpose({
    openDetails: async () => {
        activeTab.value = 'details'
        await nextTick()
        if (window.matchMedia('(max-width: 1100px)').matches) {
            mobilePanelOpen.value = true
        }
        await nextTick()
    }
})
const selectMobileTab = async (tab: (typeof tabs)[number]) => {
    activeTab.value = tab
    await nextTick()
    mobilePanelOpen.value = !(props.itemType === 'note' && tab === 'edit')
}
onMounted(() => {
    if (
        props.itemType === 'folder' &&
        activeTab.value === 'edit' &&
        window.matchMedia('(max-width: 1100px)').matches
    ) {
        mobilePanelOpen.value = true
    }
})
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

defineEmits<{
    download: []
    favorite: []
    rename: []
    delete: []
    back: []
    shareChanged: [state: ShareState]
    tagsChanged: [tags: string[]]
}>()

const navigateTabs = async (event: KeyboardEvent) => {
    if (props.busy || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
        return
    }

    event.preventDefault()
    const index = tabs.indexOf(activeTab.value)

    let next: number

    if (event.key === 'Home') {
        next = 0
    } else if (event.key === 'End') {
        next = tabs.length - 1
    } else {
        const direction = event.key === 'ArrowRight' ? 1 : -1
        next = (index + direction + tabs.length) % tabs.length
    }

    activeTab.value = tabs[next]!
    await nextTick()
    document.getElementById(props.itemType + '-' + activeTab.value + '-tab')?.focus()
}
</script>

<style scoped>
@reference "~/assets/css/tailwind.css";

@layer components {
    .action-button {
        @apply inline-flex min-h-11 min-w-0 items-center justify-center gap-2 border;
        @apply cursor-pointer rounded-lg text-sm leading-normal font-medium transition-colors duration-200;
        @apply focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-60;
        @apply focus-visible:outline-offset-2 focus-visible:outline-accent max-phone:pr-2 max-phone:pl-2;
    }
}
</style>
