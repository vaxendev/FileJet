<template>
    <aside
        v-if="waiting || (unfinished && !active)"
        role="status"
        class="fixed top-20 right-4 z-1000 w-80 max-w-[calc(100vw_-_2rem)] rounded-xl border
            border-divider bg-surface p-4 text-sm text-foreground shadow-xl"
    >
        <p class="font-semibold">
            {{
                waiting
                    ? $msg('Connection interrupted')
                    : $msg('Unfinished upload available')
            }}
        </p>
        <p class="mt-2 text-xs leading-5 text-muted">
            {{
                waiting
                    ? $msg('Waiting for the connection. Your upload will resume automatically.')
                    : $msg(
                          'Select the same files and destination to continue where you left off. Unfinished uploads are kept for 24 hours.'
                      )
            }}
        </p>
        <button
            v-if="!active"
            type="button"
            class="mt-3 text-xs text-accent underline disabled:opacity-50"
            :disabled="discarding"
            @click="discard"
        >
            {{ discarding ? $msg('Discarding…') : $msg('Discard unfinished uploads') }}
        </button>
        <p
            v-if="errorMessage"
            role="alert"
            class="mt-2 text-xs text-danger"
        >
            {{ $msg(errorMessage || '') }}
        </p>
    </aside>
</template>
<script setup lang="ts">
import {
    uploadJobs,
    unfinishedUploadCount,
    discardUnfinishedUploads
} from '~/utils/resumableUpload'
const currentUser = useAuthUser()
const route = useRoute()

const scope = computed(() => {
    return route.path.startsWith('/request/')
        ? `request:${String(route.params.token)}`
        : (currentUser.value?.id ?? '')
})
const unfinished = ref(0)
const discarding = ref(false)
const errorMessage = ref('')

const jobs = computed(() => {
    return [...uploadJobs.values()].filter(job => {
        return job.scope === scope.value
    })
})
const active = computed(() => {
    return jobs.value.length > 0
})
const waiting = computed(() => {
    return jobs.value.some(job => {
        return job.state === 'waiting'
    })
})

const refresh = () => {
    unfinished.value = scope.value ? unfinishedUploadCount(scope.value) : 0
}
const discard = async () => {
    discarding.value = true
    errorMessage.value = ''
    try {
        await discardUnfinishedUploads(scope.value)
        refresh()
    } catch (error) {
        errorMessage.value = (error as Error).message
    } finally {
        discarding.value = false
    }
}
onMounted(() => {
    refresh()
    window.addEventListener('filejet:uploads', refresh)
    window.addEventListener('storage', refresh)
})
onBeforeUnmount(() => {
    window.removeEventListener('filejet:uploads', refresh)
    window.removeEventListener('storage', refresh)
})
watch(scope, refresh)
</script>
