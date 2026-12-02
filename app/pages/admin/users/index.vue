<template>
    <div class="space-y-5">
        <div class="flex flex-wrap items-center justify-between gap-3">
            <div>
                <p class="mb-2 text-xs font-medium text-accent">
                    {{ $msg('Account management') }}
                </p>
                <h1 class="text-2xl font-semibold tracking-tight text-foreground">
                    {{ $msg('Users') }}
                </h1>
                <p class="mt-1 text-sm text-muted">
                    {{ $msg('Manage accounts, passwords, roles and storage limits.') }}
                </p>
            </div>
            <div class="flex gap-2">
                <button
                    class="admin-button"
                    :disabled="pending || saving"
                    @click="refreshUsers()"
                >
                    {{ $msg('Refresh') }}
                </button>
                <NuxtLink
                    to="/admin/users/new"
                    class="admin-button bg-primary! text-on-primary! no-underline"
                >
                    {{ $msg('Add user') }}
                </NuxtLink>
            </div>
        </div>
        <p
            v-if="error"
            role="alert"
            class="rounded-xl border border-danger-border bg-danger-surface p-4 text-sm text-danger"
        >
            {{ $msg('Could not load administration data. Try Refresh.') }}
        </p>
        <Teleport to="body">
            <dialog
                ref="editDialog"
                aria-labelledby="edit-user-title"
                aria-describedby="edit-user-description"
                class="m-auto max-h-[calc(100dvh-2rem)] w-[min(36rem,calc(100vw-2rem))] overflow-y-auto
                    rounded-2xl border border-control-border bg-surface p-0 text-foreground
                    shadow-2xl backdrop:bg-black/65"
                v-on="backdrop"
                @cancel.prevent="closeEditor"
                @close="closeEditor"
            >
                <form
                    v-if="selected"
                    class="space-y-5 p-5 max-phone:p-4"
                    :aria-busy="saving"
                    @submit.prevent="saveUser"
                >
                    <div class="flex items-start justify-between gap-3">
                        <div class="min-w-0">
                            <h2
                                id="edit-user-title"
                                class="text-lg font-semibold wrap-anywhere"
                            >
                                {{ $msg('Edit') }} {{ selected.username }}
                            </h2>
                            <p
                                id="edit-user-description"
                                class="mt-1 text-xs leading-5 text-muted"
                            >
                                {{ $msg('Currently using') }}
                                {{ formatFileSize(selected.storageUsed) }}. Update this account below.
                            </p>
                        </div>
                        <button
                            type="button"
                            class="admin-button shrink-0 px-2!"
                            :aria-label="$msg('Close user editor')"
                            :disabled="saving"
                            @click="closeEditor"
                        >
                            <Icon
                                name="solar:close-circle-linear"
                                size="22"
                            />
                        </button>
                    </div>
                    <div class="grid grid-cols-2 gap-4 max-mobile:grid-cols-1">
                        <label class="space-y-2 text-sm text-content">
                            <span class="block">
                                {{ $msg('Username') }}
                            </span>
                            <input
                                ref="usernameInput"
                                v-model="draftUsername"
                                type="text"
                                required
                                minlength="3"
                                maxlength="50"
                                autocomplete="off"
                                class="admin-input"
                                :disabled="saving"
                            />
                        </label>
                        <label class="space-y-2 text-sm text-content">
                            <span class="block">{{ $msg('Email') }}
                                <span class="text-xs text-muted">
                                    {{ $msg('(optional)') }}
                                </span></span>
                            <input
                                v-model="draftEmail"
                                type="email"
                                maxlength="255"
                                autocomplete="off"
                                class="admin-input"
                                :disabled="saving"
                            />
                        </label>
                    </div>
                    <div class="grid grid-cols-2 gap-4 max-mobile:grid-cols-1">
                        <label class="space-y-2 text-sm text-content">
                            <span class="block">
                                {{ $msg('Role') }}
                            </span>
                            <select
                                v-model="draftRole"
                                class="admin-input"
                                :disabled="saving || selected.id === currentUser?.id"
                            >
                                <option value="USER">
                                    {{ $msg('User') }}
                                </option>
                                <option value="ADMIN">
                                    {{ $msg('Administrator') }}
                                </option>
                            </select>
                            <span
                                v-if="selected.id === currentUser?.id"
                                class="block text-xs text-muted"
                            >
                                {{
                                    $msg(
                                        'Your own administrator role cannot be removed.'
                                    )
                                }}
                            </span>
                        </label>
                        <label class="space-y-2 text-sm text-content">
                            <span class="block">
                                {{ $msg('Storage limit (MiB)') }}
                            </span>
                            <input
                                v-model="draftQuota"
                                type="number"
                                min="0"
                                step="any"
                                required
                                class="admin-input"
                                :disabled="saving"
                            />
                            <span class="block text-xs text-muted">
                                {{
                                    $msg(
                                        '1,024 MiB = 1 GiB. The limit must cover current usage.'
                                    )
                                }}
                            </span>
                        </label>
                    </div>
                    <fieldset
                        class="space-y-3 border-t border-divider pt-4"
                        :disabled="saving"
                    >
                        <legend class="pr-2 text-sm font-medium text-foreground">
                            {{ $msg('Change password') }}
                        </legend>
                        <p class="text-xs leading-5 text-muted">
                            {{
                                $msg(
                                    "Leave both fields blank to keep the current password. You can set a new password without the user's current password."
                                )
                            }}
                        </p>
                        <div class="grid grid-cols-2 gap-4 max-mobile:grid-cols-1">
                            <label class="space-y-2 text-sm text-content">
                                <span class="block">
                                    {{ $msg('New password') }}
                                </span>
                                <input
                                    v-model="draftPassword"
                                    type="password"
                                    minlength="8"
                                    maxlength="100"
                                    autocomplete="new-password"
                                    class="admin-input"
                                />
                                <span class="block text-xs text-muted">
                                    {{ $msg('At least 8 characters.') }}
                                </span>
                            </label>
                            <label class="space-y-2 text-sm text-content">
                                <span class="block">
                                    {{ $msg('Confirm new password') }}
                                </span>
                                <input
                                    v-model="draftConfirmPassword"
                                    type="password"
                                    :required="Boolean(draftPassword)"
                                    maxlength="100"
                                    autocomplete="new-password"
                                    class="admin-input"
                                />
                            </label>
                        </div>
                    </fieldset>
                    <p
                        v-if="saveError"
                        role="alert"
                        class="text-sm text-danger"
                    >
                        {{ $msg(saveError || '') }}
                    </p>
                    <div class="flex flex-wrap justify-end gap-2 border-t border-divider pt-4">
                        <button
                            type="button"
                            class="admin-button"
                            :disabled="saving"
                            @click="closeEditor"
                        >
                            {{ $msg('Cancel') }}
                        </button>
                        <button
                            type="submit"
                            class="admin-button bg-primary! text-on-primary!"
                            :disabled="saving"
                        >
                            {{ saving ? $msg('Saving...') : $msg('Save changes') }}
                        </button>
                    </div>
                </form>
            </dialog>
        </Teleport>
        <section class="overflow-hidden rounded-xl border border-divider bg-surface">
            <div
                class="flex flex-wrap items-center justify-between gap-3 border-b border-divider p-4"
            >
                <h2 class="text-sm font-semibold text-foreground">
                    {{ $msg('Users') }} <span class="text-muted">({{ data?.total ?? 0 }})</span>
                </h2>
                <form
                    class="flex min-w-0 flex-wrap gap-2"
                    @submit.prevent="applySearch"
                >
                    <input
                        v-model="searchDraft"
                        :aria-label="$msg('Search users')"
                        maxlength="100"
                        :placeholder="$msg('Username or email')"
                        type="search"
                        class="admin-input w-60! max-mobile:w-full!"
                    />
                    <button
                        type="submit"
                        class="admin-button"
                        :disabled="saving"
                    >
                        {{ $msg('Search') }}
                    </button>
                </form>
            </div>
            <p
                v-if="pending"
                role="status"
                class="p-5 text-sm text-muted"
            >
                {{ $msg('Loading users...') }}
            </p>
            <div
                v-else
                class="overflow-x-auto"
            >
                <table class="w-full text-left text-sm">
                    <thead class="text-xs text-muted">
                        <tr>
                            <th class="p-4 font-medium">
                                {{ $msg('Account') }}
                            </th>
                            <th class="p-4 font-medium">
                                {{ $msg('Role') }}
                            </th>
                            <th class="p-4 font-medium">
                                {{ $msg('Storage') }}
                            </th>
                            <th class="p-4 font-medium">
                                <span class="sr-only">
                                    {{ $msg('Actions') }}
                                </span>
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="user in data?.users"
                            :key="user.id"
                            class="border-t border-divider"
                        >
                            <td class="p-4">
                                <p class="font-medium wrap-anywhere text-foreground">
                                    <NuxtLink
                                        :to="`/admin/users/${user.id}`"
                                        class="text-foreground no-underline hover:text-accent"
                                    >
                                        {{ user.username }}
                                    </NuxtLink> <span
                                        v-if="user.id === currentUser?.id"
                                        class="text-xs text-muted"
                                                >
                                        {{ $msg('(you)') }}
                                    </span>
                                </p>
                                <p class="mt-1 text-xs wrap-anywhere text-muted">
                                    {{ user.email || $msg('No email') }}
                                </p>
                            </td>
                            <td class="p-4">
                                <span
                                    class="rounded-md bg-control px-2 py-1 text-xs text-content"
                                >
                                    {{ user.role === 'ADMIN' ? $msg('Admin') : $msg('User') }}
                                </span>
                            </td>
                            <td class="p-4 text-xs whitespace-nowrap text-content">
                                {{ formatFileSize(user.storageUsed) }} / {{ formatFileSize(user.storageLimit) }}
                            </td>
                            <td class="p-4 text-right">
                                <div class="flex justify-end gap-2">
                                    <NuxtLink
                                        :to="`/admin/users/${user.id}`"
                                        class="admin-button no-underline"
                                        :aria-label="
                                            $msg('Details for {p0}', {
                                                p0: user.username
                                            })
                                        "
                                    >
                                        {{ $msg('Details') }}
                                    </NuxtLink>
                                    <button
                                        class="admin-button"
                                        :aria-label="$msg('Edit {p0}', { p0: user.username })"
                                        :disabled="saving"
                                        @click="editUser(user)"
                                    >
                                        {{ $msg('Edit') }}
                                    </button>
                                </div>
                            </td>
                        </tr>
                        <tr v-if="!data?.users.length">
                            <td
                                colspan="4"
                                class="p-6 text-center text-muted"
                            >
                                {{ $msg('No users found.') }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div
                class="flex items-center justify-between gap-2 border-t border-divider p-4 text-xs
                    text-muted"
            >
                <span>
                    {{ $msg('Page') }} {{ page }} {{ $msg('of') }} {{ totalPages }}
                </span>
                <div class="flex gap-2">
                    <button
                        class="admin-button"
                        :disabled="page <= 1 || pending || saving"
                        @click="page--"
                    >
                        {{ $msg('Previous') }}
                    </button>
                    <button
                        class="admin-button"
                        :disabled="page >= totalPages || pending || saving"
                        @click="page++"
                    >
                        {{ $msg('Next') }}
                    </button>
                </div>
            </div>
        </section>
    </div>
</template>

<script setup lang="ts">
import { formatFileSize } from '~/utils/file'
import { adminQuotaBytes } from '~/utils/adminQuota'
import { modalBackdrop } from '~/utils/modalBackdrop'
import { adminUserUpdateSchema } from '~~/shared/schemas/admin'

definePageMeta({
    layout: 'admin',
    middleware: ['auth', 'admin']
})
useHead({
    get title() {
        return localize('Users · FileJet Admin')
    }
})
const currentUser = useAuthUser()
const { openToast } = useToast()
const page = ref(1)
const search = ref('')
const searchDraft = ref('')
const {
    data,
    error,
    pending,
    refresh: refreshUsers
} = await useFetch('/api/admin/users', {
    query: {
        page,
        search
    }
})
type AdminUser = NonNullable<typeof data.value>['users'][number]
const selected = ref<AdminUser | null>(null)
const editDialog = ref<HTMLDialogElement | null>(null)
const usernameInput = ref<HTMLInputElement | null>(null)
const draftUsername = ref('')
const draftEmail = ref('')
const draftPassword = ref('')
const draftConfirmPassword = ref('')

const draftRole = ref<'USER' | 'ADMIN'>('USER')
const draftQuota = ref('')
const originalQuota = ref('')
const saving = ref(false)
const saveError = ref('')
const totalPages = computed(() => {
    return Math.max(1, Math.ceil((data.value?.total ?? 0) / 25))
})
const applySearch = () => {
    page.value = 1
    search.value = searchDraft.value.trim()
}
const closeEditor = () => {
    if (saving.value) {
        return
    }
    selected.value = null
    draftPassword.value = draftConfirmPassword.value = ''
    saveError.value = ''
    editDialog.value?.close()
}
const backdrop = modalBackdrop(closeEditor)
watch(
    selected,
    async user => {
        if (!user) {
            return
        }
        await nextTick()
        if (selected.value !== user || !editDialog.value?.isConnected) {
            return
        }
        if (!editDialog.value.open) {
            editDialog.value.showModal()
        }
        usernameInput.value?.focus()
    },
    {
        flush: 'post'
    }
)
const editUser = (user: AdminUser) => {
    if (saving.value) {
        return
    }
    selected.value = user
    draftUsername.value = user.username
    draftEmail.value = user.email ?? ''
    draftPassword.value = draftConfirmPassword.value = ''
    draftRole.value = user.role
    draftQuota.value = originalQuota.value = String(Number(user.storageLimit) / 1048576)
    saveError.value = ''
}
const saveUser = async () => {
    if (!selected.value || saving.value) {
        return
    }
    saveError.value = ''
    let storageLimit = selected.value.storageLimit
    const quota = String(draftQuota.value)
    if (quota !== originalQuota.value) {
        try {
            storageLimit = adminQuotaBytes(quota)
        } catch (error) {
            saveError.value = (error as Error).message
            return
        }
    }
    const body = {
        username: draftUsername.value,
        email: draftEmail.value,
        role: draftRole.value,
        storageLimit,
        ...(draftPassword.value || draftConfirmPassword.value
            ? {
                  newPassword: draftPassword.value,
                  confirmPassword: draftConfirmPassword.value
              }
            : {})
    }
    const validation = adminUserUpdateSchema.safeParse(body)
    if (!validation.success) {
        saveError.value = validation.error.issues[0]?.message ?? localize('Invalid user settings.')
        return
    }
    saving.value = true
    try {
        const result = await $fetch(`/api/admin/users/${selected.value.id}`, {
            method: 'PATCH',
            body
        })
        if (currentUser.value?.id === result.user.id) {
            currentUser.value = {
                ...currentUser.value,
                ...result.user
            }
        }
        saving.value = false
        closeEditor()
        openToast(localize('User settings saved.'), 'success')
        await refreshUsers()
    } catch (error: any) {
        saveError.value = resolveApiError(error, localize('Could not save user settings.'))
    } finally {
        saving.value = false
    }
}
</script>

<style scoped>
@reference "~/assets/css/tailwind.css";
@layer components {
    .admin-button {
        @apply inline-flex min-h-10 cursor-pointer items-center justify-center rounded-lg border border-control-border bg-raised px-3 text-sm text-content hover:bg-control focus-visible:outline-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50;
    }
    .admin-input {
        @apply block h-10 w-full min-w-0 rounded-lg border border-control-border bg-input px-3 text-sm text-content outline-none focus:border-accent disabled:opacity-50;
    }
}
</style>
