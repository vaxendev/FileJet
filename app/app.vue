<script setup lang="ts">
import Toast from '~/components/ui/Toast.vue'

const route = useRoute()
const { toasts, runToastAction, resumeToasts, closeToast } = useToast()
const { confirmation, resolveConfirm } = useConfirm()

onMounted(resumeToasts)
</script>

<template>
    <UApp :toaster="null">
        <NuxtLayout>
            <NuxtPage :transition="{ name: 'page', mode: 'out-in' }" />
        </NuxtLayout>
        <UploadRecoveryNotice v-if="route.meta.layout !== 'admin'" />
        <ConfirmModal
            :show="Boolean(confirmation)"
            :title="confirmation?.title ?? ''"
            :message="confirmation?.message ?? ''"
            :confirm-text="confirmation?.confirmText"
            :cancel-text="confirmation?.cancelText"
            :variant="confirmation?.variant ?? 'neutral'"
            @confirm="resolveConfirm(true)"
            @cancel="resolveConfirm(false)"
        />
        <TransitionGroup
            name="toast"
            tag="div"
            class="toast-stack pointer-events-none fixed
                right-[calc(1rem_+_env(safe-area-inset-right,_0px))]
                bottom-[calc(1rem_+_env(safe-area-inset-bottom,_0px))] z-9999 flex
                max-h-[calc(100dvh_-_2rem)] max-w-[calc(100vw_-_2rem)] flex-col items-end gap-2
                overflow-y-auto"
        >
            <Toast
                v-for="toast in toasts"
                :key="`${toast.id}:${toast.actionVariant ?? 'default'}`"
                :show="true"
                :message="toast.message"
                :type="toast.type"
                :action-label="toast.actionLabel"
                :action-variant="toast.actionVariant"
                :pending="toast.pending"
                @action="runToastAction(toast.id)"
                @close="closeToast(toast.id)"
            />
        </TransitionGroup>
    </UApp>
</template>
