<template>
    <div class="login-page flex min-h-dvh w-full items-center justify-center bg-canvas p-4">
        <div
            class="login-card flex w-full max-w-152 flex-col rounded-3xl border border-control-border
                bg-surface p-8 max-mobile:p-5"
        >
            <h2
                class="m-0 mb-14 font-login text-[1.8rem]
                    text-foreground"
            >
                {{ $msg('Login') }}
            </h2>
            <div class="form-group m-0 mb-8 flex flex-col gap-[0.3rem]">
                <label
                    class="block font-login text-sm leading-[inherit]
                        font-medium text-foreground uppercase"
                >{{ $msg('Username') }}<i class="ml-1 text-danger not-italic">*</i></label>
                <input
                    class="w-full rounded-md border border-control-border bg-control p-3.5 text-base
                        leading-[inherit] text-foreground outline-none focus:border
                        focus:border-highlight"
                    type="text"
                    v-model="username"
                />
            </div>
            <div class="form-group m-0 mb-8 flex flex-col gap-[0.3rem]">
                <label
                    class="block font-login text-sm leading-[inherit]
                        font-medium text-foreground uppercase"
                >{{ $msg('Password') }}<i class="ml-1 text-danger not-italic">*</i></label>
                <div class="input-box relative w-full">
                    <input
                        class="w-full rounded-md border border-control-border bg-control p-3.5 pr-12
                            text-base leading-[inherit] text-foreground outline-none focus:border
                            focus:border-highlight"
                        :type="isView ? 'text' : 'password'"
                        @keyup.enter="handleLogin"
                        v-model="password"
                    />
                    <button
                        v-if="password.length > 0"
                        @click="isView = !isView"
                        class="password-icon absolute top-1/2 right-[0.6rem] flex size-8
                            -translate-y-1/2 cursor-pointer items-center justify-center rounded-md
                            border-0 bg-control text-[1.1rem] text-foreground transition-colors
                            duration-300 hover:bg-divider"
                    >
                        <Icon :name="isView ? 'lucide:eye' : 'lucide:eye-closed'" />
                    </button>
                </div>
            </div>
            <div class="login-actions flex gap-3">
                <button
                    @click="handleLogin"
                    class="login-btn flex-1 cursor-pointer rounded-md border border-highlight
                        bg-highlight p-2.5 text-[1.1rem] text-on-primary transition-colors
                        duration-300 hover:border-foreground"
                >
                    <Icon name="lucide:lock" />
                    {{ $msg('Login') }}
                </button>
                <button
                    class="auth-btn flex size-[2.8rem] shrink-0 cursor-pointer items-center
                        justify-center rounded-md border border-control-border bg-control text-2xl
                        leading-[inherit] text-foreground transition-colors duration-300
                        hover:border-highlight"
                >
                    <Icon name="lucide:fingerprint" />
                </button>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { loginSchema } from '~~/shared/schemas/auth'

const username = ref('')
const password = ref('')
const isView = ref(false)

const currentUser = useAuthUser()

const { openToast } = useToast()

const handleLogin = async () => {
    const result = loginSchema.safeParse({
        username: username.value,
        password: password.value
    })

    if (!result.success) {
        openToast(
            localize(result.error.issues[0]?.message || localize('Geçersiz bilgiler.')),
            'error'
        )

        return
    }

    try {
        await $fetch('/api/auth/login', {
            method: 'POST',
            body: {
                username: username.value,
                password: password.value
            }
        })

        const user = await $fetch('/api/users/@me')

        currentUser.value = user

        openToast(localize('Logged in successfully'), 'success')

        await navigateTo('/home')
    } catch (e: any) {
        openToast(resolveApiError(e, localize('Login failed')), 'error')
    }
}
</script>
