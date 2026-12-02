<template>
    <div
        v-if="totalPages > 0"
        :aria-label="$msg('Pagination')"
        class="pagination flex h-14 shrink-0 items-center justify-center gap-1 rounded-br-panel
            rounded-bl-panel border border-t-0 border-divider bg-surface grid-pagination:mt-3
            grid-pagination:rounded-none grid-pagination:border-0 grid-pagination:bg-transparent"
        :class="{ 'grid-pagination': viewMode === 'grid' }"
    >
        <button
            type="button"
            class="page-button flex size-[2.2rem] cursor-pointer items-center justify-center rounded-lg
                border border-divider bg-transparent text-sm leading-normal font-medium text-label
                hover:enabled:bg-raised hover:enabled:text-foreground disabled:cursor-not-allowed
                disabled:opacity-35"
            :aria-label="$msg('Previous page')"
            :disabled="modelValue === 1"
            @click="previousPage"
        >
            <Icon
                class="block size-4.5 shrink-0 text-lg"
                name="solar:alt-arrow-left-linear"
            />
        </button>
        <template
            v-for="(page, index) in visiblePages"
            :key="index"
        >
            <span
                v-if="page === '...'"
                class="page-dots px-[0.3rem] py-0 text-muted"
            >
                ...
            </span>
            <button
                v-else
                type="button"
                class="page-button flex size-[2.2rem] cursor-pointer items-center justify-center
                    rounded-lg border border-divider bg-transparent text-sm leading-normal
                    font-medium text-label hover:enabled:bg-raised hover:enabled:text-foreground
                    disabled:cursor-not-allowed disabled:opacity-35 is-active:border-primary
                    is-active:bg-primary is-active:text-on-primary is-active:hover:bg-primary
                    is-active:hover:text-on-primary"
                :class="{ active: modelValue === page }"
                :aria-current="modelValue === page ? 'page' : undefined"
                :aria-label="$msg('Page {p0}', { p0: page })"
                @click="goToPage(Number(page))"
            >
                {{ page }}
            </button>
        </template>
        <button
            type="button"
            class="page-button flex size-[2.2rem] cursor-pointer items-center justify-center rounded-lg
                border border-divider bg-transparent text-sm leading-normal font-medium text-label
                hover:enabled:bg-raised hover:enabled:text-foreground disabled:cursor-not-allowed
                disabled:opacity-35"
            :aria-label="$msg('Next page')"
            :disabled="modelValue === totalPages"
            @click="nextPage"
        >
            <Icon
                class="block size-4.5 shrink-0 text-lg"
                name="solar:alt-arrow-right-linear"
            />
        </button>
    </div>
</template>

<script setup lang="ts">
const props = withDefaults(
    defineProps<{
        modelValue: number
        totalPages: number
        viewMode?: 'list' | 'grid'
    }>(),
    {
        viewMode: 'list'
    }
)

const emit = defineEmits<{
    'update:modelValue': [value: number]
}>()

const visiblePages = computed(() => {
    const total = props.totalPages
    const current = props.modelValue

    if (total <= 4) {
        return Array.from(
            {
                length: total
            },
            (_, i) => {
                return i + 1
            }
        )
    }

    if (current <= 3) {
        return [1, 2, 3, 4, '...']
    }

    if (current >= total - 2) {
        return ['...', total - 3, total - 2, total - 1, total]
    }

    return ['...', current - 1, current, current + 1, '...']
})

const previousPage = () => {
    if (props.modelValue > 1) {
        emit('update:modelValue', props.modelValue - 1)
    }
}

const nextPage = () => {
    if (props.modelValue < props.totalPages) {
        emit('update:modelValue', props.modelValue + 1)
    }
}

const goToPage = (page: number) => {
    emit('update:modelValue', page)
}
</script>
