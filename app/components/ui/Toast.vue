<template>
    <div
        v-if="show"
        class="toast group/toast pointer-events-auto relative z-9999 flex flex-none items-center border
            is-error:border-danger-border is-error:bg-danger-surface is-error:text-danger-content"
        :class="
            [
                type,
                { 'toast--trash-inline': actionVariant === 'trash-undo' },
                actionVariant === 'trash-undo'
                    ? 'min-h-16 w-100 max-w-[calc(100vw_-_2rem)] flex-nowrap gap-4 rounded-lg border-toast-border bg-toast-surface px-4 py-3.5 text-content shadow-none'
                    : 'w-max max-w-[min(28rem,_calc(100vw_-_2rem))] gap-[0.6rem] rounded-3xl border-info-border bg-info-surface px-4 py-3 text-info-content shadow-[0_0.25rem_1rem_#00000026]'
            ]
        "
    >
        <template v-if="actionVariant === 'trash-undo'">
            <span
                class="trash-toast-message min-w-0 flex-auto truncate text-sm leading-normal font-normal
                    text-content"
            >
                {{ $msg(message) }}
            </span>
            <div class="trash-toast-controls flex flex-none flex-nowrap items-center gap-3.5">
                <button
                    v-if="actionLabel"
                    type="button"
                    class="trash-toast-undo inline-flex min-h-7 flex-none cursor-pointer items-center
                        justify-center rounded-full border border-control-border bg-transparent
                        px-3.5 py-1 text-sm leading-tight font-normal whitespace-nowrap text-content
                        hover:enabled:bg-raised disabled:cursor-wait disabled:opacity-65"
                    :disabled="pending"
                    @click="$emit('action')"
                >
                    {{ pending ? $msg('Restoring...') : $msg(actionLabel) }}
                </button>
                <button
                    type="button"
                    class="trash-toast-close inline-flex size-5 flex-none cursor-pointer items-center
                        justify-center border-0 bg-transparent p-0 text-muted hover:text-content"
                    @click="$emit('close')"
                >
                    <svg
                        width="14"
                        height="14"
                        viewBox="0 0 16 16"
                        fill="none"
                    >
                        <path
                            d="M3 3L13 13M13 3L3 13"
                            stroke="currentColor"
                            stroke-width="1.5"
                            stroke-linecap="round"
                        />
                    </svg>
                </button>
            </div>
        </template>
        <template v-else>
            <Icon
                class="toast-icon flex-none text-info-content group-[.error]/toast:text-danger"
                :name="type === 'error' ? 'solar:close-circle-linear' : 'solar:check-circle-linear'"
                size="1rem"
            />
            <span
                class="toast-message min-w-0 text-[0.8rem] leading-normal wrap-anywhere
                    whitespace-pre-line"
                >{{ $msg(message) }}</span
            >
            <button
                v-if="actionLabel"
                type="button"
                class="toast-action ml-3 flex-none cursor-pointer border-0 bg-transparent px-0 py-1
                    text-[0.8rem] font-semibold text-inherit hover:enabled:underline
                    disabled:cursor-wait disabled:opacity-65"
                :disabled="pending"
                @click="$emit('action')"
            >
                {{ pending ? $msg('Restoring...') : actionLabel }}
            </button>
        </template>
    </div>
</template>

<script setup lang="ts">
withDefaults(
    defineProps<{
        message: string
        show: boolean
        type?: 'success' | 'error'
        actionLabel?: string | null
        actionVariant?: 'trash-undo' | null
        pending?: boolean
    }>(),
    {
        type: 'success',
        actionLabel: null,
        actionVariant: null,
        pending: false
    }
)

defineEmits<{
    action: []
    close: []
}>()
</script>
