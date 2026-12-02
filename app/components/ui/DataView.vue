<template>
    <div
        class="data-view relative flex min-h-0 min-w-0 flex-1 flex-col rounded-panel
            with-list-pagination:rounded-br-none with-list-pagination:rounded-bl-none"
        :class="{ 'drag-active': isDragging }"
        @dragenter="dragenter"
        @dragover="handleDragover"
        @dragleave="handleDragleave"
        @drop="drop"
    >
        <div
            class="view-content min-h-0 min-w-0 flex-1"
            :class="
                [
                    viewMode === 'list' ? 'list-view' : 'grid-view',
                    { 'empty-view': $slots.empty && !isLoading, 'loading-view': isLoading }
                ]
            "
        >
            <slot
                v-if="isLoading"
                name="loading"
            />
            <slot
                v-else-if="$slots.empty"
                name="empty"
            />
            <slot
                v-else
                :name="viewMode"
            />
        </div>
        <Transition name="fade">
            <div
                v-if="isDragging"
                class="drop-overlay pointer-events-none absolute inset-0 z-20 flex items-center
                    justify-center rounded-[inherit] border-2 border-dashed border-highlight"
            >
                <span
                    class="drop-message flex max-w-[calc(100%_-_2rem)] items-center gap-2 rounded-md
                        border border-divider bg-surface px-4 py-3 text-center text-sm
                        leading-[inherit] font-medium text-content"
                >
                    <Icon
                        class="shrink-0 text-accent"
                        name="solar:cloud-upload-bold"
                    />{{ $msg(dropText) }}
                </span>
            </div>
        </Transition>
    </div>
</template>

<script setup lang="ts">
const props = defineProps<{
    viewMode: 'list' | 'grid'
    isDragging?: boolean
    isLoading?: boolean
    dropText?: string
}>()

const emit = defineEmits<{
    dragover: [event: DragEvent]
    dragleave: [event: DragEvent]
    drop: [event: DragEvent]
}>()

const { isDragging, dragenter, dragover, dragleave, drop } = useFileDrop(
    event => {
        return emit('drop', event)
    },
    () => {
        return Boolean(props.dropText)
    }
)

const handleDragover = (event: DragEvent) => {
    dragover(event)

    if (isDragging.value) {
        emit('dragover', event)
    }
}

const handleDragleave = (event: DragEvent) => {
    dragleave(event)

    if (!isDragging.value) {
        emit('dragleave', event)
    }
}
</script>

<style scoped>
@reference "~/assets/css/tailwind.css";

@layer components {
    .view-content.list-view {
        @apply flex flex-col overflow-hidden rounded-[inherit] border border-divider bg-surface;
    }

    .view-content.grid-view {
        @apply grid grid-cols-5 content-start gap-3 overflow-y-auto;
        @apply max-desktop:grid-cols-4 max-laptop:grid-cols-3 max-tablet:grid-cols-2 max-phone:grid-cols-1;
    }

    .view-content.empty-view,
    .view-content.loading-view {
        @apply flex items-center justify-center;
    }
}
</style>
