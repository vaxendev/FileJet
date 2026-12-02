import { messageKey } from '../utils/locale.ts'
import { z } from 'zod'
import { accountProfileSchema } from './account.ts'

const adminUserSettingsSchema = z
    .object({
        role: z.enum(['USER', 'ADMIN']),
        storageLimit: z
            .string()
            .regex(/^\d{1,19}$/, messageKey('Enter a storage limit in bytes.'))
            .refine(value => {
                return /^\d{1,19}$/.test(value) && BigInt(value) <= 9223372036854775807n
            }, messageKey('Storage limit is too large.'))
    })
    .strict()

export const adminUserUpdateSchema = adminUserSettingsSchema
    .extend({
        username: accountProfileSchema.shape.username.optional(),
        email: accountProfileSchema.shape.email.optional(),
        newPassword: z
            .string()
            .min(8, messageKey('New password must contain at least 8 characters.'))
            .max(100)
            .optional(),
        confirmPassword: z.string().max(100).optional()
    })
    .strict()
    .refine(
        value => {
            return value.newPassword === value.confirmPassword
        },
        {
            message: messageKey('New passwords do not match.'),
            path: ['confirmPassword']
        }
    )

export const adminUserCreateSchema = adminUserSettingsSchema
    .extend({
        username: accountProfileSchema.shape.username,
        email: accountProfileSchema.shape.email,
        password: z
            .string()
            .min(8, messageKey('Password must contain at least 8 characters.'))
            .max(100),
        confirmPassword: z.string().min(1, messageKey('Confirm the password.')).max(100)
    })
    .strict()
    .refine(
        value => {
            return value.password === value.confirmPassword
        },
        {
            message: messageKey('Passwords do not match.'),
            path: ['confirmPassword']
        }
    )

export const adminUserDeleteSchema = z
    .object({
        confirmUsername: z.string().min(1).max(50)
    })
    .strict()
