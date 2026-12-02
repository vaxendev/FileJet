import { localize } from './messages.ts'

async function readFolderEntries(entries: FileSystemEntry[]): Promise<File[]> {
    const files: File[] = []

    const visit = async (entry: FileSystemEntry, parent = ''): Promise<void> => {
        const path = parent ? `${parent}/${entry.name}` : entry.name

        if (entry.isFile) {
            const file = await new Promise<File>((resolve, reject) => {
                return (entry as FileSystemFileEntry).file(resolve, reject)
            })

            Object.defineProperty(file, 'webkitRelativePath', {
                value: path,
                configurable: true
            })
            files.push(file)

            return
        }

        const reader = (entry as FileSystemDirectoryEntry).createReader()

        while (true) {
            const children = await new Promise<FileSystemEntry[]>((resolve, reject) => {
                return reader.readEntries(resolve, reject)
            })

            if (!children.length) {
                break
            }

            for (const child of children) {
                await visit(child, path)
            }
        }
    }

    for (const entry of entries) {
        await visit(entry)
    }

    return files
}

export async function getDroppedUploadItems(dataTransfer: DataTransfer): Promise<{
    files: File[]
    folderFiles: File[]
}> {
    // Snapshot all handles and files synchronously; the browser protects drop data after the event.
    const fallbackFiles = Array.from(dataTransfer.files)
    const items = Array.from(dataTransfer.items).filter(item => {
        return item.kind === 'file'
    })

    const snapshots = items.map((item, index) => {
        return {
            entry: item.webkitGetAsEntry?.(),
            file: item.getAsFile?.() ?? fallbackFiles[index]
        }
    })

    const files: File[] = []
    const folderFiles: File[] = []

    const addFile = (file: File) => {
        if (file.webkitRelativePath?.includes('/')) {
            folderFiles.push(file)
        } else {
            files.push(file)
        }
    }

    if (!snapshots.length) {
        fallbackFiles.forEach(addFile)

        return {
            files,
            folderFiles
        }
    }

    for (const { entry, file } of snapshots) {
        if (entry?.isDirectory) {
            folderFiles.push(...(await readFolderEntries([entry])))
        } else if (entry?.isFile) {
            const droppedFile = await new Promise<File>((resolve, reject) => {
                return (entry as FileSystemFileEntry).file(resolve, reject)
            })

            addFile(droppedFile)
        } else if (file) {
            addFile(file)
        } else {
            throw new Error(
                localize('Could not read a dropped item. Please try selecting it with Upload.')
            )
        }
    }

    return {
        files,
        folderFiles
    }
}
