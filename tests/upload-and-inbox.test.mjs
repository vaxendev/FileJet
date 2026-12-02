import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { test } from 'node:test'
import { loadSource } from './helpers/source-module.mjs'

const id = '10000000-0000-4000-8000-000000000001'
const { parseUploadManifest, UPLOAD_CHUNK_SIZE } = loadSource('shared/utils/resumableUpload.ts')
const { parseSender } = loadSource('shared/utils/sender.ts')
const { getInboxPreview, inboxPreviewRange } = loadSource('shared/utils/inboxPreview.ts')
const { parseFileRequest, assertRequestOpen, validateRequestFiles, availableRequestFilename } =
    loadSource('server/utils/inboxValidation.ts')

function file(name = 'plan.txt', content = Buffer.from('plan')) {
    return {
        name,
        type: 'text/plain',
        path: name,
        size: content.length,
        hashes: [createHash('sha256').update(content).digest('hex')]
    }
}

function manifest(options = {}) {
    return {
        kind: 'files',
        folderId: null,
        files: [file()],
        ...options
    }
}

test('upload manifests preserve folder destinations, file checksums and replacement revisions', () => {
    const value = parseUploadManifest(
        manifest({
            folderId: id,
            replaceFileId: id,
            expectedRevision: 3
        })
    )

    assert.equal(value.folderId, id)
    assert.equal(value.replaceFileId, id)
    assert.equal(value.expectedRevision, 3)
    assert.deepEqual(value.files, [file()])
})

for (const kind of ['files', 'notes', 'folders', 'inbox']) {
    test(`${kind} manifests reject invalid hashes, names and paths`, () => {
        const options = {
            kind,
            requestToken: id
        }
        const valid = file()
        if (kind === 'folders') {
            valid.path = 'Project/plan.txt'
        }

        assert.equal(
            parseUploadManifest(
                manifest({
                    ...options,
                    files: [valid]
                })
            ).kind,
            kind
        )
        for (const invalid of [
            {
                ...valid,
                name: '../plan.txt'
            },
            {
                ...valid,
                hashes: ['bad']
            },
            {
                ...valid,
                path: '../plan.txt'
            },
            {
                ...valid,
                size: -1
            }
        ]) {
            assert.throws(() => {
                parseUploadManifest(
                    manifest({
                        ...options,
                        files: [invalid]
                    })
                )
            })
        }
    })
}

test('manifest file count limits differ by destination and duplicate Inbox filenames stay allowed', () => {
    for (const [kind, limit] of [
        ['files', 6],
        ['notes', 10],
        ['folders', 2000]
    ]) {
        assert.throws(() => {
            parseUploadManifest(
                manifest({
                    kind,
                    files: Array.from(
                        {
                            length: limit + 1
                        },
                        () => {
                            return file()
                        }
                    )
                })
            )
        }, /Choose between/)
    }

    assert.throws(() => {
        parseUploadManifest(
            manifest({
                files: [file(), file()]
            })
        )
    }, /Duplicate/)
    assert.equal(
        parseUploadManifest(
            manifest({
                kind: 'inbox',
                requestToken: id,
                files: [file(), file()]
            })
        ).files.length,
        2
    )
})

test('upload parts enforce alignment, size and SHA-256 before accepting bytes', () => {
    const content = Buffer.from('plan')
    const upload = parseUploadManifest(manifest())
    const { assertUploadChunk } = loadSource('server/utils/resumableUpload.ts', {
        stubs: {
            'server/utils/prisma.ts': {
                prisma: {}
            },
            'server/utils/auth.ts': {},
            'server/utils/files.ts': {},
            'server/utils/storage.ts': {},
            'server/utils/fileVersions.ts': {},
            'server/utils/fileSecurity.ts': {},
            'server/utils/clamav.ts': {},
            'server/utils/hiddenAccess.ts': {},
            'server/utils/hiddenItems.ts': {}
        }
    })

    assert.doesNotThrow(() => {
        assertUploadChunk(upload, 0, 0, content)
    })
    for (const [index, offset, bytes] of [
        [1, 0, content],
        [0, 1, content],
        [0, UPLOAD_CHUNK_SIZE, content],
        [0, 0, Buffer.from('short')],
        [0, 0, Buffer.from('evil')]
    ]) {
        assert.throws(
            () => {
                assertUploadChunk(upload, index, offset, bytes)
            },
            {
                statusCode: 400
            }
        )
    }
})

test('Inbox settings preserve an unchanged expiration but reject a new expired date', () => {
    const expiresAt = '2026-01-01T00:00:00.000Z'
    const now = Date.parse('2026-02-01T00:00:00.000Z')
    const body = {
        title: '  Project  ',
        expiresAt
    }

    assert.throws(
        () => {
            parseFileRequest(body, now)
        },
        {
            statusCode: 400
        }
    )
    const value = parseFileRequest(body, now, true)
    assert.equal(value.title, 'Project')
    assert.equal(value.expiresAt.toISOString(), expiresAt)
    assert.equal(value.maxFileSize, 10 * 1024 * 1024)
    assert.equal(value.maxFiles, 100)
})

test('closed, expired and full file requests reject submissions', () => {
    const request = {
        is_open: true,
        expires_at: null,
        received_count: 1,
        max_files: 2
    }
    assert.doesNotThrow(() => {
        assertRequestOpen(request, 1, 100)
    })
    for (const invalid of [
        {
            ...request,
            is_open: false
        },
        {
            ...request,
            expires_at: new Date(99)
        },
        {
            ...request,
            received_count: 2
        }
    ]) {
        assert.throws(
            () => {
                assertRequestOpen(invalid, 1, 100)
            },
            {
                statusCode: 410
            }
        )
    }
})

test('Inbox files keep quota accounting in bytes and reject traversal and size violations', () => {
    const parts = [
        {
            filename: 'plan.txt',
            data: Buffer.from('plan')
        }
    ]
    assert.equal(validateRequestFiles(parts, 4), 4n)
    assert.throws(
        () => {
            validateRequestFiles(parts, 3)
        },
        {
            statusCode: 413
        }
    )
    assert.throws(
        () => {
            validateRequestFiles(
                [
                    {
                        ...parts[0],
                        filename: '../plan.txt'
                    }
                ],
                4
            )
        },
        {
            statusCode: 400
        }
    )
})

test('incoming name conflicts preserve extensions, UTF-8 limits and existing files', () => {
    const names = new Set(['plan.txt', 'plan (1).txt'])
    assert.equal(availableRequestFilename('Plan.txt', names), 'Plan (2).txt')
    const original = 'é'.repeat(120) + '.txt'
    const candidate = availableRequestFilename(original, new Set([original.toLowerCase()]))
    assert.ok(Buffer.byteLength(candidate) <= 255)
    assert.match(candidate, / \(1\)\.txt$/)
    assert.deepEqual([...names], ['plan.txt', 'plan (1).txt'])
})

test('sender metadata retains trimming and rejects non-text or oversized fields', () => {
    assert.deepEqual(
        parseSender({
            senderName: '  Ada  ',
            senderNote: '  plan  '
        }),
        {
            senderName: 'Ada',
            senderNote: 'plan'
        }
    )
    for (const value of [
        {
            senderName: 1
        },
        {
            senderNote: 'x'.repeat(1001)
        }
    ]) {
        assert.throws(() => {
            parseSender(value)
        })
    }
})

test('HTML and SVG Inbox previews remain escaped text while supported media retains its type', () => {
    assert.equal(getInboxPreview('index.html', 'text/html').kind, 'text')
    assert.equal(
        getInboxPreview('image.svg', 'image/svg+xml').contentType,
        'text/plain; charset=utf-8'
    )
    assert.equal(getInboxPreview('clip.mp4', 'video/mp4').kind, 'video')
    assert.equal(getInboxPreview('archive.zip', 'application/zip').kind, 'unsupported')
})

test('preview byte ranges support suffixes and reject malformed or unsatisfiable ranges', () => {
    assert.deepEqual(inboxPreviewRange('bytes=2-6', 10), {
        start: 2,
        end: 6
    })
    assert.deepEqual(inboxPreviewRange('bytes=-3', 10), {
        start: 7,
        end: 9
    })
    assert.deepEqual(inboxPreviewRange('bytes=0-', 10), {
        start: 0,
        end: 9
    })
    for (const value of ['bytes=10-', 'bytes=4-2', 'bytes=-0', 'bytes=0-1,3-4', 'items=0-1']) {
        assert.equal(inboxPreviewRange(value, 10), null)
    }
})
