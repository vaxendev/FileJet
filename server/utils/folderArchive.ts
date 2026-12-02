import { safeStoragePath } from '~~/server/utils/fileSecurity'
import { stat, readFile } from 'node:fs/promises'
import { zipSync, strToU8 } from 'fflate'
import { prisma } from './prisma'
import { throwError } from './error'
import { libraryFolderScopes } from './hiddenItems'

export async function createFolderArchive(userId: string, folderId: string, publicShare = false) {
    const root = await prisma.folders.findFirst({
        where: {
            id: folderId,
            user_id: userId,
            ...(publicShare
                ? {
                      hidden: false
                  }
                : {})
        }
    })

    if (!root) {
        throwError(404, 'Folder not found.')
    }

    const sanitizeEntryName = (name: string) => {
        const value = name.replace(/[/\\\0:]/g, '_').trim()

        return !value || value === '.' || value === '..' ? '_' : value
    }

    const usedEntryPaths = new Set<string>()

    const getUniqueEntryPath = (filePath: string, itemId: string) => {
        let name = filePath

        while (usedEntryPaths.has(name)) {
            name = `${filePath}-${itemId}`
        }

        usedEntryPaths.add(name)

        return name
    }

    const folderPaths = new Map<string, string>([
        [root.id, getUniqueEntryPath(sanitizeEntryName(root.name), root.id)]
    ])

    let pending = [root.id]

    while (pending.length) {
        const children = await prisma.folders.findMany({
            where: {
                user_id: userId,
                hidden: false,
                parent_folder_id: {
                    in: pending
                }
            }
        })

        pending = []

        for (const folder of children) {
            if (folderPaths.has(folder.id)) {
                continue
            }

            const parentPath = folder.parent_folder_id
                ? folderPaths.get(folder.parent_folder_id)
                : undefined

            if (!parentPath) {
                continue
            }

            folderPaths.set(
                folder.id,
                getUniqueEntryPath(`${parentPath}/${sanitizeEntryName(folder.name)}`, folder.id)
            )

            pending.push(folder.id)
        }
    }

    const where = {
        user_id: userId,
        hidden: false,
        folder_id: {
            in: [...folderPaths.keys()]
        }
    }

    const [files, notes] = await Promise.all([
        prisma.files.findMany({
            where
        }),
        prisma.notes.findMany({
            where
        })
    ])

    const zipEntries: Record<string, Uint8Array> = {}

    // Boş klasörleri de ZIP'e ekle.
    for (const folderPath of folderPaths.values()) {
        zipEntries[`${folderPath}/`] = new Uint8Array(0)
    }

    for (const file of files) {
        const folderPath = file.folder_id ? folderPaths.get(file.folder_id) : undefined

        if (!folderPath) {
            throwError(409, 'Invalid file folder.')
        }

        const filePath = await safeStoragePath(userId, file.storage_key)
        const info = await stat(filePath)

        if (!info.isFile()) {
            throwError(404, 'A stored file is missing.')
        }

        const content = await readFile(filePath)

        const entryName = getUniqueEntryPath(
            `${folderPath}/${sanitizeEntryName(file.original_name)}`,
            file.id
        )

        zipEntries[entryName] = new Uint8Array(content)
    }

    for (const note of notes) {
        const folderPath = note.folder_id ? folderPaths.get(note.folder_id) : undefined

        if (!folderPath) {
            throwError(409, 'Invalid note folder.')
        }

        const entryName = getUniqueEntryPath(
            `${folderPath}/${sanitizeEntryName(note.title)}.txt`,
            note.id
        )

        zipEntries[entryName] = strToU8(note.content)
    }

    const zip = zipSync(zipEntries, {
        level: 6
    })

    if (publicShare) {
        await prisma.$transaction(
            async tx => {
                const { folders, hiddenFolders } = await libraryFolderScopes(userId, tx)
                const currentFolders = new Map(
                    folders.map(folder => {
                        return [folder.id, folder.parent_folder_id]
                    })
                )
                const [currentFiles, currentNotes] = await Promise.all([
                    tx.files.findMany({
                        where: {
                            user_id: userId,
                            id: {
                                in: files.map(file => {
                                    return file.id
                                })
                            }
                        },
                        select: {
                            hidden: true,
                            folder_id: true
                        }
                    }),
                    tx.notes.findMany({
                        where: {
                            user_id: userId,
                            id: {
                                in: notes.map(note => {
                                    return note.id
                                })
                            }
                        },
                        select: {
                            hidden: true,
                            folder_id: true
                        }
                    })
                ])
                if (
                    currentFiles.length !== files.length ||
                    currentNotes.length !== notes.length ||
                    [...folderPaths.keys()].some(id => {
                        return !currentFolders.has(id) || hiddenFolders.has(id)
                    }) ||
                    [...currentFiles, ...currentNotes].some(item => {
                        return item.hidden || !item.folder_id || hiddenFolders.has(item.folder_id)
                    })
                ) {
                    throwError(409, 'Folder visibility changed. Try again.')
                }
            },
            {
                isolationLevel: 'RepeatableRead'
            }
        )
    }

    return {
        data: Buffer.from(zip),
        name: sanitizeEntryName(root.name) + '.zip'
    }
}
