<template>
    <Teleport to="body">
        <Transition name="notice">
            <section
                v-if="active"
                class="upload-status pointer-events-none fixed right-4 bottom-4 z-1000 w-72
                    max-w-[calc(100vw_-_2rem)] rounded-xl border border-divider bg-surface p-3"
            >
                <div
                    class="upload-status-heading mb-2 flex items-center gap-2 text-sm leading-normal
                        font-medium text-content"
                >
                    <Icon
                        class="shrink-0 text-accent"
                        name="solar:cloud-upload-bold"
                    />
                    <span>
                        {{ processing ? $msg('Processing...') : label }}
                    </span>
                    <span
                        v-if="value !== null"
                        class="upload-percentage ml-auto text-xs leading-[inherit] text-muted"
                    >
                        {{ value }}%
                    </span>
                </div>
                <div class="upload-progress h-2 overflow-hidden rounded-sm bg-divider">
                    <div
                        class="upload-progress-bar h-full rounded-sm bg-primary
                            is-indeterminate:opacity-45"
                        :class="{ indeterminate: value === null }"
                        :style="{ width: value === null ? '100%' : `${value}%` }"
                    />
                </div>
            </section>
        </Transition>
    </Teleport>
</template>

<script setup lang="ts">
const props = withDefaults(
    defineProps<{
        active: boolean
        progress: number | null
        processing?: boolean
        label?: string
    }>(),
    {
        processing: false,
        get label() {
            return localize('Uploading files...')
        }
    }
)

const value = computed(() => {
    return props.progress === null ? null : Math.max(0, Math.min(100, props.progress))
})
</script>
