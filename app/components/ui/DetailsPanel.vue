<template>
    <div class="details-panel flex w-full min-w-0 flex-col gap-3">
        <div
            class="details-actions grid w-full grid-cols-2 gap-2 rounded-3xl border border-divider
                bg-surface p-2"
        >
            <button
                v-if="actions.includes('download')"
                class="actions-btn download border-primary bg-primary text-on-primary
                    hover:border-primary hover:bg-primary/85 hover:text-on-primary"
                @click="emit('download')"
            >
                <Icon name="solar:download-bold" />
                {{ $msg('Download') }}
            </button>
            <button
                v-if="actions.includes('rename')"
                class="actions-btn border-control-border bg-control text-content
                    hover:border-hover-border hover:bg-divider hover:text-foreground"
                @click="emit('rename')"
            >
                <Icon name="solar:pen-bold" />
                {{ $msg('Rename') }}
            </button>
            <button
                v-if="actions.includes('favorite')"
                class="actions-btn border-control-border bg-control text-content
                    hover:border-hover-border hover:bg-divider hover:text-foreground"
                @click="emit('favorite')"
            >
                <Icon :name="isFavorite ? 'solar:star-bold' : 'solar:star-linear'" />
                {{ isFavorite ? $msg('Remove Favorite') : $msg('Favorite') }}
            </button>
            <button
                v-if="itemType === 'file' && canCopy && actions.includes('copy')"
                type="button"
                class="actions-btn copy border-control-border bg-control text-content
                    hover:border-hover-border hover:bg-divider hover:text-foreground"
                :disabled="isCopying"
                @click="emit('copy')"
            >
                <Icon name="solar:copy-bold" />
                {{ isCopying ? $msg('Copying...') : $msg('Copy') }}
            </button>
            <button
                v-if="actions.includes('delete')"
                class="actions-btn delete border-control-border bg-control text-danger
                    hover:border-danger-border hover:bg-danger-surface hover:text-danger-hover"
                @click="emit('delete')"
            >
                <Icon name="solar:trash-bin-trash-bold" />
                {{ $msg('Delete') }}
            </button>
        </div>
        <div
            v-if="showInfo"
            class="details-info w-full overflow-hidden rounded-3xl border border-divider bg-surface"
        >
            <div
                class="info-title flex h-12 items-center gap-[0.45rem] border-b border-b-divider
                    px-[0.9rem] py-0 text-[0.85rem] font-semibold text-foreground [&_.icon]:size-4
                    [&_.icon]:shrink-0 [&_.icon]:text-accent [&_svg]:size-4 [&_svg]:shrink-0
                    [&_svg]:text-accent"
            >
                <Icon name="solar:info-circle-bold" />
                {{ $msg('Information') }}
            </div>
            <slot name="info" />
        </div>
        <ShareBox
            :item-id="itemId"
            :item-type="itemType"
        />
    </div>
</template>

<script setup lang="ts">
type Action = 'download' | 'rename' | 'copy' | 'favorite' | 'delete'

withDefaults(
    defineProps<{
        itemId: string
        itemType: 'file' | 'folder' | 'note'
        actions?: Action[]
        isFavorite?: boolean
        isCopying?: boolean
        canCopy?: boolean
        showInfo: boolean
    }>(),
    {
        actions: () => {
            return ['rename', 'favorite', 'delete']
        },
        isFavorite: false,
        isCopying: false,
        canCopy: false,
        showInfo: true
    }
)

const emit = defineEmits<{
    download: []
    rename: []
    copy: []
    favorite: []
    delete: []
}>()
</script>

<style scoped>
@reference "~/assets/css/tailwind.css";

@layer components {
    .actions-btn {
        @apply flex details-action-icons h-10 w-full min-w-0 px-2 py-0;
        @apply items-center justify-center gap-2 rounded-md border text-sm font-medium;
        @apply cursor-pointer leading-normal whitespace-nowrap transition-colors duration-200;
        @apply nth-2:col-start-1 nth-2:row-start-2;
        @apply max-tiny:gap-1 max-tiny:px-1 max-tiny:py-0 max-tiny:text-xs max-tiny:leading-[inherit];
    }
}
</style>
