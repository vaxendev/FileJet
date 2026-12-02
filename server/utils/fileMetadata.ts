import { safeStoragePath } from '~~/server/utils/fileSecurity'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { realpath, stat } from 'node:fs/promises'
import { sep } from 'node:path'
import { createHash } from 'node:crypto'
import type { FileTechnicalMetadata } from '~~/shared/types/fileMetadata'
import { storagePath } from './files'
import { prisma } from './prisma'

const execFileAsync = promisify(execFile)
const pendingExtractions = new Map<string, Promise<FileTechnicalMetadata>>()

const getPositiveNumber = (value: unknown) => {
    const number = typeof value === 'string' || typeof value === 'number' ? Number(value) : NaN

    return Number.isFinite(number) && number > 0 ? number : undefined
}

const getShortText = (value: unknown) => {
    return typeof value === 'string' && value.length <= 128 ? value : undefined
}

export function parseProbeMetadata(raw: unknown): FileTechnicalMetadata {
    if (!raw || typeof raw !== 'object') {
        return {}
    }

    const probe = raw as {
        streams?: Record<string, unknown>[]
        format?: Record<string, unknown>
    }

    const streams = Array.isArray(probe.streams)
        ? probe.streams.filter(stream => {
              return stream && typeof stream === 'object'
          })
        : []

    const video = streams.find(stream => {
        return (
            stream.codec_type === 'video' &&
            (
                stream.disposition as
                    | {
                          attached_pic?: number
                      }
                    | undefined
            )?.attached_pic !== 1
        )
    })

    const audio = streams.find(stream => {
        return stream.codec_type === 'audio'
    })
    const rate = getShortText(video?.avg_frame_rate)?.split('/')
    const fps =
        rate?.length === 2 ? getPositiveNumber(Number(rate[0]) / Number(rate[1])) : undefined

    return Object.fromEntries(
        Object.entries({
            width: getPositiveNumber(video?.width),
            height: getPositiveNumber(video?.height),
            duration:
                getPositiveNumber(probe.format?.duration) ??
                getPositiveNumber(video?.duration) ??
                getPositiveNumber(audio?.duration),
            fps,
            format: getShortText(probe.format?.format_name)
        }).filter(([, value]) => {
            return value !== undefined
        })
    )
}

type StoredFile = {
    id: string
    user_id: string
    storage_key: string
    mime_type: string | null
    technical_metadata: unknown
    metadata_signature: string | null
    metadata_checked_at: Date | null
}

export async function getFileMetadata(file: StoredFile): Promise<FileTechnicalMetadata> {
    if (!/^(image|audio|video)\//.test(file.mime_type ?? '')) {
        return {}
    }

    const pendingMetadata = pendingExtractions.get(file.id)

    if (pendingMetadata) {
        return pendingMetadata
    }

    if (pendingExtractions.size >= 2) {
        return {}
    }

    const work = extract(file).finally(() => {
        return pendingExtractions.delete(file.id)
    })
    pendingExtractions.set(file.id, work)

    return work
}

async function extract(file: StoredFile): Promise<FileTechnicalMetadata> {
    try {
        if (!file.storage_key.startsWith(`${file.user_id}/`)) {
            return {}
        }

        const [filePath, ownerRoot] = await Promise.all([
            safeStoragePath(file.user_id, file.storage_key),
            realpath(storagePath(file.user_id))
        ])

        if (!filePath.startsWith(ownerRoot + sep)) {
            return {}
        }

        const fileStat = await stat(filePath)

        if (!fileStat.isFile()) {
            return {}
        }

        const provider = createHash('sha256')
            .update(process.env.FFPROBE_PATH || 'ffprobe')
            .digest('hex')
            .slice(0, 16)

        const signature = `v4:${fileStat.size}:${fileStat.mtimeMs}:${provider}`
        const cached = (file.technical_metadata as FileTechnicalMetadata | null) ?? {}

        if (
            file.metadata_signature === signature &&
            (Object.keys(cached).length ||
                Date.now() - (file.metadata_checked_at?.getTime() ?? 0) < 3600000)
        ) {
            return cached
        }

        let metadata: FileTechnicalMetadata = {}

        try {
            const { stdout } = await execFileAsync(
                process.env.FFPROBE_PATH || 'ffprobe',
                [
                    '-v',
                    'error',
                    '-protocol_whitelist',
                    'file',
                    '-format_whitelist',
                    'mov,matroska,webm,avi,mp3,wav,flac,ogg,aac,png_pipe,jpeg_pipe,webp_pipe,gif,tiff_pipe,bmp_pipe,ico',
                    '-max_alloc',
                    '16777216',
                    '-probesize',
                    '5000000',
                    '-analyzeduration',
                    '3000000',
                    '-threads',
                    '1',
                    '-show_entries',
                    'stream=codec_type,width,height,duration,avg_frame_rate:stream_disposition=attached_pic:format=duration,format_name',
                    '-of',
                    'json',
                    '-i',
                    filePath
                ],
                {
                    timeout: 8000,
                    maxBuffer: 256 * 1024,
                    windowsHide: true,
                    encoding: 'utf8'
                }
            )

            metadata = parseProbeMetadata(JSON.parse(stdout))
        } catch {
            // Probing is optional; preserve the empty metadata result when ffprobe fails.
        }

        await prisma.files.updateMany({
            where: {
                id: file.id,
                user_id: file.user_id,
                storage_key: file.storage_key
            },
            data: {
                technical_metadata: JSON.parse(JSON.stringify(metadata)),
                metadata_checked_at: new Date(),
                metadata_signature: signature
            }
        })

        return metadata
    } catch {
        return {}
    }
}
