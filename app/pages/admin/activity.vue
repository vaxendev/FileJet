<script setup lang="ts">
import { activityActions } from '~~/shared/types/activity'
import { adminActionLabels, type AdminHistoryPage } from '~~/shared/types/adminActivity'
definePageMeta({
    layout: 'admin',
    middleware: ['auth', 'admin']
})
useHead({
    get title() {
        return localize('Activity history · FileJet Admin')
    }
})
const route = useRoute()
const source = ref<'user' | 'admin'>(route.query.source === 'admin' ? 'admin' : 'user')
const userId = ref(typeof route.query.userId === 'string' ? route.query.userId : '')

const account = ref('')
const actor = ref('')
const search = ref('')
const action = ref('')
const type = ref('')
const from = ref('')
const to = ref('')

const data = ref<AdminHistoryPage | null>(null)
const loading = ref(false)
const error = ref('')

let generation = 0
let timer: ReturnType<typeof setTimeout> | undefined

const load = async (more = false) => {
    clearTimeout(timer)
    const current = ++generation
    loading.value = true
    error.value = ''
    try {
        const until = to.value ? new Date(to.value + 'T00:00:00') : null
        if (until) {
            until.setDate(until.getDate() + 1)
        }
        const result = await $fetch<AdminHistoryPage>('/api/admin/activity', {
            query: {
                source: source.value,
                userId: userId.value || undefined,
                user: account.value || undefined,
                actor: source.value === 'admin' ? actor.value || undefined : undefined,
                q: search.value || undefined,
                action: action.value || undefined,
                type: source.value === 'user' ? type.value || undefined : undefined,
                from: from.value ? new Date(from.value + 'T00:00:00').toISOString() : undefined,
                to: until?.toISOString(),
                cursor: more ? (data.value?.nextCursor ?? undefined) : undefined
            }
        })
        if (current !== generation) {
            return
        }
        if (more && data.value?.source === result.source) {
            result.items = [...data.value.items, ...result.items] as typeof result.items
        }
        data.value = result
    } catch (err: any) {
        if (current === generation) {
            error.value = resolveApiError(err, localize('Could not load administration history.'))
        }
    } finally {
        if (current === generation) {
            loading.value = false
        }
    }
}
const changed = () => {
    ++generation
    clearTimeout(timer)
    data.value = null
    loading.value = true
    timer = setTimeout(() => {
        return load()
    }, 300)
}
watch(source, () => {
    action.value = ''
    type.value = ''
    actor.value = ''
    changed()
})
watch([userId, account, actor, search, action, type, from, to], changed)
watch(
    () => {
        return [route.query.source, route.query.userId]
    },
    () => {
        source.value = route.query.source === 'admin' ? 'admin' : 'user'
        userId.value = typeof route.query.userId === 'string' ? route.query.userId : ''
        changed()
    }
)
const clear = () => {
    userId.value = ''
    account.value = ''
    actor.value = ''
    search.value = ''
    action.value = ''
    type.value = ''
    from.value = ''
    to.value = ''
}
onMounted(() => {
    return load()
})
onBeforeUnmount(() => {
    ++generation
    clearTimeout(timer)
})
</script>
<template>
    <div class="space-y-5">
        <div class="flex flex-wrap items-start justify-between gap-3">
            <div>
                <h1 class="text-2xl font-semibold text-foreground">
                    {{ $msg('Activity history') }}
                </h1>
                <p class="mt-2 text-sm text-muted">
                    {{
                        $msg(
                            'Browse account activity and changes made through administration.'
                        )
                    }}
                </p>
            </div>
            <button
                type="button"
                class="admin-history-button"
                :disabled="loading"
                @click="load()"
            >
                <Icon name="solar:refresh-linear" />{{ $msg('Refresh') }}
            </button>
        </div>
        <div class="flex flex-wrap gap-2">
            <button
                type="button"
                class="admin-history-button"
                :class="{ 'bg-accent/15! text-accent!': source === 'user' }"
                :aria-pressed="source === 'user'"
                @click="source = 'user'"
            >
                {{ $msg('User activity') }}
            </button>
            <button
                type="button"
                class="admin-history-button"
                :class="{ 'bg-accent/15! text-accent!': source === 'admin' }"
                :aria-pressed="source === 'admin'"
                @click="source = 'admin'"
            >
                {{ $msg('Admin actions') }}
            </button>
        </div>
        <div
            class="grid grid-cols-3 gap-3 rounded-2xl border border-divider bg-surface p-4
                max-[1000px]:grid-cols-2 max-mobile:grid-cols-1"
        >
            <label class="admin-history-label">
                {{ source === 'user' ? $msg('Item name') : $msg('Search names') }}<input
                    v-model="search"
                    :aria-label="$msg('Search history')"
                    type="search"
                    maxlength="120"
                    :placeholder="$msg('Search…')"
                    class="admin-history-input"
                                                                                  />
            </label>
            <label class="admin-history-label">
                {{ $msg('Account') }}<input
                    v-model="account"
                    :aria-label="$msg('Account username')"
                    type="search"
                    maxlength="100"
                    :placeholder="$msg('Username')"
                    class="admin-history-input"
                                     />
            </label>
            <label
                v-if="source === 'admin'"
                class="admin-history-label"
            >
                {{ $msg('Administrator') }}<input
                    v-model="actor"
                    :aria-label="$msg('Administrator username')"
                    type="search"
                    maxlength="100"
                    :placeholder="$msg('Who made the change')"
                    class="admin-history-input"
                                           />
            </label>
            <label
                v-else
                class="admin-history-label"
            >
                {{ $msg('Type') }}<select
                    v-model="type"
                    :aria-label="$msg('Item type')"
                    class="admin-history-input"
                                  >
                    <option value="">
                        {{ $msg('All types') }}
                    </option>
                    <option
                        v-for="kind in ['file', 'folder', 'note', 'inbox', 'batch']"
                        :key="kind"
                        :value="kind"
                    >
                        {{ kind }}
                    </option>
                </select>
            </label>
            <label class="admin-history-label">
                {{ $msg('Action') }}<select
                    v-model="action"
                    :aria-label="$msg('History action')"
                    class="admin-history-input"
                                    >
                    <option value="">
                        {{ $msg('All actions') }}
                    </option>
                    <option
                        v-for="(label, key) in source === 'user'
                            ? activityActions
                            : adminActionLabels"
                        :key="key"
                        :value="key"
                    >
                        {{ $msg(label) }}
                    </option>
                </select>
            </label>
            <label class="admin-history-label">
                {{ $msg('From') }}<input
                    v-model="from"
                    :aria-label="$msg('History from')"
                    type="date"
                    class="admin-history-input" />
            </label>
            <label class="admin-history-label">
                {{ $msg('To') }}<input
                    v-model="to"
                    :aria-label="$msg('History to')"
                    type="date"
                    class="admin-history-input"
                                />
            </label>
            <div class="col-span-full flex flex-wrap items-center gap-2">
                <span
                    v-if="userId"
                    class="text-xs break-all text-muted"
                >
                    {{ $msg('Account ID:') }} {{ userId }}
                </span>
                <button
                    type="button"
                    class="admin-history-button ml-auto"
                    @click="clear"
                >
                    {{ $msg('Clear filters') }}
                </button>
            </div>
        </div>
        <section class="rounded-2xl border border-divider bg-surface p-5 max-mobile:p-4">
            <p class="mt-0 mb-4 text-xs leading-5 text-muted">
                {{
                    source === 'user'
                        ? $msg(
                              'Recorded file, folder and note changes across accounts. File and note contents are not shown.'
                          )
                        : $msg(
                              'Successful account changes include the administrator and before/after role and quota. Records remain after account deletion.'
                          )
                }}
            </p>
            <p
                v-if="error"
                role="alert"
                class="mb-4 text-sm text-danger"
            >
                {{ $msg(error || '') }}
            </p>
            <p
                v-if="loading && !data"
                role="status"
                class="py-5 text-sm text-muted"
            >
                {{ $msg('Loading history…') }}
            </p>
            <AdminActivityList
                v-else
                :user-items="data?.source === 'user' ? data.items : []"
                :admin-items="data?.source === 'admin' ? data.items : []"
            />
            <button
                v-if="data?.nextCursor"
                type="button"
                class="admin-history-button mx-auto mt-5 flex"
                :disabled="loading"
                @click="load(true)"
            >
                {{ $msg('Load more') }}
            </button>
        </section>
    </div>
</template>
<style scoped>
@reference "~/assets/css/tailwind.css";
.admin-history-button {
    @apply inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl border border-control-border bg-surface px-4 text-sm text-content hover:bg-control disabled:cursor-not-allowed disabled:opacity-50;
}
.admin-history-label {
    @apply flex min-w-0 flex-col gap-2 text-xs text-muted;
}
.admin-history-input {
    @apply min-h-11 w-full min-w-0 rounded-lg border border-control-border bg-input px-3 py-2 text-sm text-content outline-none focus:border-accent;
}
</style>
