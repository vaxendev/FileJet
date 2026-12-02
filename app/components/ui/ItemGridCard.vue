<template>
    <UCard
        variant="outline"
        :ui="{ body: 'contents' }"
        class="file-card group/file-card flex min-h-40 min-w-0 cursor-pointer flex-col justify-start
            gap-2.5 overflow-hidden rounded-xl border border-divider bg-surface p-2.5 ring-0
            transition-colors duration-200 hover:border-hover-border hover:bg-control
            selected:border-hover-border"
        :class="{ selected }"
    >
        <div
            class="file-preview relative aspect-4/3 w-full shrink-0 overflow-hidden rounded-lg
                bg-preview"
            :class="{ selected }"
        >
            <slot name="preview">
                <div
                    class="file-preview-placeholder flex h-full items-center justify-center
                        text-[3.5rem] text-highlight"
                >
                    <Icon :name="icon" />
                </div>
            </slot>
            <div
                class="file-overlay absolute inset-x-0 top-0 z-2 flex items-start justify-between p-2
                    transition-opacity duration-200 group-focus-within/file-card:pointer-events-auto
                    group-focus-within/file-card:opacity-100
                    group-hover/file-card:pointer-events-auto group-hover/file-card:opacity-100
                    touch:pointer-events-auto touch:opacity-100
                    folder-overlay-empty:pointer-events-none"
                :class="
                    selected
                        ? 'pointer-events-auto opacity-100'
                        : 'pointer-events-none opacity-0'
                "
                @click.stop
            >
                <slot name="actions" />
            </div>
            <div
                v-if="tags?.length"
                class="pointer-events-none absolute inset-x-2 bottom-2 z-1"
            >
                <ItemTags
                    :tags="tags"
                    overlay
                />
            </div>
        </div>
        <div class="file-details flex min-w-0 flex-col p-0">
            <slot name="title">
                <strong
                    class="file-name-input grid-name-input"
                    :title="title"
                >
                    {{ title }}
                </strong>
            </slot>
            <div
                class="file-metadata flex min-w-0 items-center gap-[0.175rem] text-xs leading-normal
                    font-normal text-muted"
            >
                <slot name="metadata" />
            </div>
        </div>
        <slot name="footer" />
    </UCard>
</template>

<script setup lang="ts">
withDefaults(
    defineProps<{
        tags?: string[]
        selected?: boolean
        title?: string
        icon?: string
    }>(),
    {
        selected: false,
        title: '',
        icon: 'solar:file-bold'
    }
)
</script>

<style scoped>
.file-preview.selected::after {
    position: absolute;
    inset: 0;
    z-index: 1;
    border: 2px solid var(--color-accent);
    border-radius: inherit;
    pointer-events: none;
    content: '';
}
</style>
