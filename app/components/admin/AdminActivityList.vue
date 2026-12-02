<script setup lang="ts">
import { activityActions } from '~~/shared/types/activity'
import {
    adminActionLabels,
    type AdminEvent,
    type AdminUserActivity
} from '~~/shared/types/adminActivity'
import { formatFileSize } from '~/utils/file'
defineProps<{
    userItems?: AdminUserActivity[]
    adminItems?: AdminEvent[]
}>()
const date = (value: string) => {
    return new Date(value).toLocaleString(currentLocaleTag())
}
</script>
<template>
    <ul
        v-if="userItems?.length"
        class="m-0 list-none divide-y divide-divider p-0"
    >
        <li
            v-for="item in userItems"
            :key="item.id"
            class="flex min-w-0 gap-3 py-4 first:pt-0 last:pb-0"
        >
            <Icon
                name="solar:history-linear"
                class="mt-1 shrink-0 text-xl text-accent"
                aria-hidden="true"
            />
            <div class="min-w-0 flex-1">
                <div class="flex flex-wrap justify-between gap-2">
                    <strong class="text-sm text-foreground">
                        {{ $msg(activityActions[item.action] ?? item.action) }}
                    </strong>
                    <time
                        :datetime="item.createdAt"
                        class="text-xs text-muted"
                    >
                        {{ date(item.createdAt) }}
                    </time>
                </div>
                <NuxtLink
                    :to="`/admin/users/${item.userId}`"
                    class="mt-1 inline-block text-xs break-all text-accent no-underline hover:underline"
                >
                    {{ item.username }}
                </NuxtLink>
                <p class="mt-1 mb-0 text-sm break-all text-content">
                    {{ item.name }}
                </p>
                <p
                    v-if="item.previousName"
                    class="mt-1 mb-0 text-xs break-all text-muted"
                >
                    {{ $msg('Previously:') }} {{ item.previousName }}
                </p>
                <p
                    v-if="item.location"
                    class="mt-1 mb-0 text-xs break-all text-muted"
                >
                    {{ $msg('Destination:') }} {{ item.location }}
                </p>
                <span
                    class="mt-2 inline-block rounded bg-control px-2 py-1 text-[0.7rem] text-muted"
                >
                    {{ localizeItemType(item.type) }}
                </span>
            </div>
        </li>
    </ul>
    <ul
        v-else-if="adminItems?.length"
        class="m-0 list-none divide-y divide-divider p-0"
    >
        <li
            v-for="item in adminItems"
            :key="item.id"
            class="flex min-w-0 gap-3 py-4 first:pt-0 last:pb-0"
        >
            <Icon
                name="solar:shield-user-linear"
                class="mt-1 shrink-0 text-xl text-accent"
                aria-hidden="true"
            />
            <div class="min-w-0 flex-1">
                <div class="flex flex-wrap justify-between gap-2">
                    <strong class="text-sm text-foreground">
                        {{ $msg(adminActionLabels[item.action]) }}
                    </strong>
                    <time
                        :datetime="item.createdAt"
                        class="text-xs text-muted"
                    >
                        {{ date(item.createdAt) }}
                    </time>
                </div>
                <template v-if="item.team">
                    <p class="mt-1 mb-0 text-sm wrap-anywhere text-content">
                        {{ item.team.name }}
                    </p>
                    <p class="mt-1 mb-0 text-xs wrap-anywhere text-muted">
                        {{ $msg('Message ID') }} {{ item.team.messageId }} · {{ item.username ?? $msg('Deleted user') }}
                    </p>
                </template>
                <p
                    v-else
                    class="mt-1 mb-0 text-sm break-all text-content"
                >
                    {{ item.username }}
                </p>
                <p class="mt-1 mb-0 text-xs break-all text-muted">
                    {{ $msg('By') }} {{ item.actorName }}{{ item.actorId ? '' : $msg('· account removed') }}
                </p>
                <p
                    v-if="item.roleBefore !== item.roleAfter"
                    class="mt-2 mb-0 text-xs text-muted"
                >
                    {{ $msg('Role:') }}
                    {{
                        item.roleBefore
                            ? $msg(item.roleBefore === 'ADMIN' ? 'Administrator' : 'User')
                            : '—'
                    }} → {{
                        item.roleAfter
                            ? $msg(item.roleAfter === 'ADMIN' ? 'Administrator' : 'User')
                            : $msg('Removed')
                    }}
                </p>
                <p
                    v-if="item.quotaBefore !== item.quotaAfter"
                    class="mt-1 mb-0 text-xs text-muted"
                >
                    {{ $msg('Quota:') }}
                    {{ item.quotaBefore === null ? '—' : formatFileSize(item.quotaBefore) }} → {{
                        item.quotaAfter === null
                            ? $msg('Removed')
                            : formatFileSize(item.quotaAfter)
                    }}
                </p>
            </div>
        </li>
    </ul>
    <p
        v-else
        class="m-0 py-6 text-center text-sm text-muted"
    >
        {{ $msg('No activity matches these filters.') }}
    </p>
</template>
