import type { NotificationInput } from '~~/shared/types/notification'

interface ToastOptions {
    duration?: number
    notification?: false | Pick<NotificationInput, 'title' | 'category' | 'href'>
    action?: {
        label: string
        variant?: 'trash-undo'
        run: () => Promise<void>
    }
}

interface ToastEntry {
    id: string
    message: string
    type: 'success' | 'error'
    actionLabel: string | null
    actionVariant: 'trash-undo' | null
    pending: boolean
    expiresAt: number
}

interface ToastRuntime {
    actions: Map<string, () => Promise<void>>
    timers: Map<string, ReturnType<typeof setTimeout>>
}

const toastRuntimes = new WeakMap<object, ToastRuntime>()

export const useToast = () => {
    const app = useNuxtApp()
    const notificationOwner = useAuthUser().value?.id ?? null
    const { addNotification } = useNotifications()
    const toasts = useState<ToastEntry[]>('toasts', () => {
        return []
    })

    const runtime: ToastRuntime = toastRuntimes.get(app) ?? {
        actions: new Map(),
        timers: new Map()
    }

    if (!toastRuntimes.has(app)) {
        toastRuntimes.set(app, runtime)
    }

    const closeToast = (id: string) => {
        clearTimeout(runtime.timers.get(id))
        runtime.timers.delete(id)
        runtime.actions.delete(id)
        toasts.value = toasts.value.filter(toast => {
            return toast.id !== id
        })
    }

    const schedule = (toast: ToastEntry) => {
        if (!import.meta.client) {
            return
        }

        clearTimeout(runtime.timers.get(toast.id))
        runtime.timers.set(
            toast.id,
            setTimeout(
                () => {
                    return closeToast(toast.id)
                },
                Math.max(0, toast.expiresAt - Date.now())
            )
        )
    }

    const openToast = (message: string, type: 'success' | 'error', options: ToastOptions = {}) => {
        const toast: ToastEntry = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            message,
            type,
            actionLabel: options.action?.label ?? null,
            actionVariant: options.action?.variant ?? null,
            pending: false,
            expiresAt: Date.now() + (options.duration ?? 3000)
        }

        if (options.action) {
            runtime.actions.set(toast.id, options.action.run)
        }

        toasts.value.push(toast)
        schedule(toast)

        if (
            import.meta.client &&
            notificationOwner &&
            options.notification !== false &&
            (type === 'error' || options.notification)
        ) {
            const details = options.notification || {
                get title() {
                    return localize('Something needs attention')
                },
                category: 'activity' as const
            }
            addNotification(
                {
                    ...details,
                    message,
                    kind: type
                },
                notificationOwner
            )
        }

        return toast.id
    }

    const runToastAction = async (id: string) => {
        const toast = toasts.value.find(item => {
            return item.id === id
        })
        const action = runtime.actions.get(id)

        if (!toast || toast.pending || !action) {
            return
        }

        if (Date.now() >= toast.expiresAt) {
            closeToast(id)

            return
        }

        toast.pending = true
        clearTimeout(runtime.timers.get(id))

        try {
            await action()
            closeToast(id)
        } catch (error: any) {
            toast.pending = false
            openToast(
                resolveApiError(error, localize('The action could not be completed.')),
                'error'
            )
            schedule(toast)
        }
    }

    const resumeToasts = () => {
        toasts.value.forEach(schedule)
    }

    const latestToast = computed(() => {
        return toasts.value.at(-1)
    })

    return {
        toasts,
        toastMessage: computed(() => {
            return latestToast.value?.message ?? ''
        }),
        toastType: computed(() => {
            return latestToast.value?.type ?? 'success'
        }),
        showToast: computed(() => {
            return toasts.value.length > 0
        }),
        openToast,
        closeToast,
        runToastAction,
        resumeToasts
    }
}
