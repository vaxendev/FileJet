import { z } from 'zod'

export const selectionItemSchema = z.object({
    id: z.string().uuid(),
    type: z.enum(['file', 'folder', 'note'])
})

export const itemSelectionSchema = z
    .object({
        items: z.array(selectionItemSchema).min(1).max(200)
    })
    .transform(({ items }) => {
        const entries = items.map<[string, SelectionItem]>(item => {
            return [`${item.type}:${item.id}`, item]
        })
        const uniqueItems = [...new Map(entries).values()]

        return {
            items: uniqueItems
        }
    })

export const moveItemsSchema = z
    .object({
        items: z.array(selectionItemSchema).min(1).max(200),
        destinationId: z.string().uuid().nullable()
    })
    .transform(({ items, destinationId }) => {
        const entries = items.map<[string, SelectionItem]>(item => {
            return [`${item.type}:${item.id}`, item]
        })
        const uniqueItems = [...new Map(entries).values()]

        return {
            items: uniqueItems,
            destinationId
        }
    })

export type SelectionItem = z.infer<typeof selectionItemSchema>
export interface DestinationFolder {
    id: string
    name: string
    parent_folder_id: string | null
}
