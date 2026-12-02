<template>
    <Transition name="dock">
        <div
            v-if="items.length"
            class="selection-region @container w-full shrink-0"
        >
            <div
                class="selection-dock mt-3 mr-auto mb-0 ml-auto flex w-max max-w-full flex-none
                    items-center gap-3 self-center rounded-full border border-control-border
                    bg-surface pt-2 pr-3 pb-2 pl-4 text-foreground shadow-[0_6px_24px_#0003]
                    dock-compact:flex-wrap dock-compact:justify-between dock-compact:gap-2
                    dock-compact:rounded-[18px] dock-compact:p-3"
            >
                <span class="selection-count shrink-0 text-sm font-medium whitespace-nowrap">
                    {{ items.length }} {{ $msg('selected') }}
                </span>
                <div
                    class="selection-buttons flex items-stretch overflow-hidden rounded-full border
                        border-control-border bg-control dock-compact:order-3
                        dock-compact:[flex:1_1_100%] dock-compact:flex-wrap dock-compact:rounded-xl"
                >
                    <button
                        class="selection-button text-content hover:enabled:bg-raised
                            hover:enabled:text-foreground"
                        type="button"
                        :disabled="working"
                        @click="$emit('clear')"
                    >
                        <Icon
                            class="block size-4.5 shrink-0 text-lg"
                            name="solar:checklist-minimalistic-linear"
                        />
                        {{ $msg('Deselect all') }}
                    </button>
                    <button
                        class="selection-button text-content hover:enabled:bg-raised
                            hover:enabled:text-foreground"
                        type="button"
                        :disabled="working"
                        @click="moveModalOpen = true"
                    >
                        <Icon
                            class="block size-4.5 shrink-0 text-lg"
                            name="solar:folder-path-connect-linear"
                        />
                        {{ $msg('Move') }}
                    </button>
                    <button
                        class="selection-button text-content hover:enabled:bg-raised
                            hover:enabled:text-foreground"
                        type="button"
                        :disabled="working"
                        @click="download"
                    >
                        <Icon
                            class="block size-4.5 shrink-0 text-lg"
                            name="solar:download-linear"
                        />
                        {{ isDownloading ? $msg('Preparing...') : $msg('Download') }}
                    </button>
                    <button
                        type="button"
                        class="selection-button delete-button text-danger
                            hover:enabled:bg-danger-surface hover:enabled:text-danger-hover"
                        :disabled="working"
                        @click="$emit('delete')"
                    >
                        <Icon
                            class="block size-4.5 shrink-0 text-lg"
                            name="solar:trash-bin-trash-linear"
                        />
                        {{ $msg('Delete') }}
                    </button>
                </div>
                <button
                    type="button"
                    class="dismiss-button inline-flex min-h-9 w-9 shrink-0 cursor-pointer items-center
                        justify-center gap-[0.4rem] rounded-full border-0 bg-transparent p-0 text-sm
                        font-medium whitespace-nowrap text-content focus-visible:outline-2
                        focus-visible:-outline-offset-3 focus-visible:outline-accent
                        hover:enabled:bg-raised hover:enabled:text-foreground
                        disabled:cursor-not-allowed disabled:opacity-45"
                    :disabled="working"
                    @click="$emit('clear')"
                >
                    <Icon
                        class="block size-4.5 shrink-0 text-lg"
                        name="solar:close-circle-linear"
                    />
                </button>
            </div>
        </div>
    </Transition>
    <MoveItemsModal
        :open="moveModalOpen"
        :items="items"
        :current-folder-id="currentFolderId"
        @close="moveModalOpen = false"
        @pending="isMoving = $event"
        @moved="$emit('moved')"
    />
</template>

<script setup lang="ts">
import type { SelectionItem } from '~~/shared/schemas/selection'

const props = withDefaults(
    defineProps<{
        items: SelectionItem[]
        busy?: boolean
        currentFolderId?: string | null
    }>(),
    {
        busy: false
    }
)

defineEmits<{
    clear: []
    delete: []
    moved: []
}>()
const moveModalOpen = ref(false)
const isMoving = ref(false)
const { downloadItems, isDownloading } = useItemActions()
const { openToast } = useToast()
const working = computed(() => {
    return props.busy || isMoving.value || isDownloading.value
})

const download = async () => {
    if (working.value) {
        return
    }

    try {
        await downloadItems([...props.items])
    } catch (error: any) {
        openToast(resolveApiError(error, localize('Could not download the selection.')), 'error')
    }
}
</script>

<style scoped>
@reference "~/assets/css/tailwind.css";

@layer components {
    .selection-button {
        @apply inline-flex min-h-9 shrink-0 items-center justify-center gap-[0.4rem] py-0;
        @apply rounded-none border-0 bg-transparent px-3 text-sm font-medium whitespace-nowrap;
        @apply cursor-pointer not-first:border-l not-first:border-l-control-border focus-visible:outline-2;
        @apply focus-visible:-outline-offset-3 focus-visible:outline-accent disabled:opacity-45;
        @apply disabled:cursor-not-allowed dock-compact:min-h-10 dock-compact:flex-auto;
    }
}
</style>
