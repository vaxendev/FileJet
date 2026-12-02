export type AuthUser = {
    role: 'USER' | 'ADMIN'
    id: string
    username: string
    email: string | null
    storageLimit: string
    storageUsed: string
}

export const useAuthUser = () => {
    return useState<AuthUser | null>('authUser', () => {
        return null
    })
}

export const useAuthLoaded = () => {
    return useState<boolean>('authLoaded', () => {
        return false
    })
}
