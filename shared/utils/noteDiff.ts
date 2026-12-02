export interface NoteDiffLine {
    kind: 'same' | 'added' | 'removed'
    text: string
}
export function diffNoteLines(before: string, after: string) {
    let truncated = before.length > 200000 || after.length > 200000
    const read = (text: string) => {
        const lines = text.slice(0, 200000).split('\n')
        if (lines.length > 1200) {
            truncated = true
        }
        return lines.slice(0, 1200).map(line => {
            if (line.length > 4000) {
                truncated = true
            }
            return line.slice(0, 4000)
        })
    }
    const beforeLines = read(before)
    const afterLines = read(after)
    const lines: NoteDiffLine[] = []

    let start = 0
    let end = 0

    while (
        start < beforeLines.length &&
        start < afterLines.length &&
        beforeLines[start] === afterLines[start]
    ) {
        lines.push({
            kind: 'same',
            text: beforeLines[start]!
        })
        start++
    }
    while (
        end < beforeLines.length - start &&
        end < afterLines.length - start &&
        beforeLines[beforeLines.length - 1 - end] === afterLines[afterLines.length - 1 - end]
    ) {
        end++
    }
    const beforeMiddle = beforeLines.slice(start, beforeLines.length - end)
    const afterMiddle = afterLines.slice(start, afterLines.length - end)

    if (beforeMiddle.length * afterMiddle.length > 200000) {
        lines.push(
            ...beforeMiddle.map(text => {
                return {
                    kind: 'removed' as const,
                    text
                }
            }),
            ...afterMiddle.map(text => {
                return {
                    kind: 'added' as const,
                    text
                }
            })
        )
    } else {
        const rows = Array.from(
            {
                length: beforeMiddle.length + 1
            },
            () => {
                return new Uint16Array(afterMiddle.length + 1)
            }
        )
        for (let i = beforeMiddle.length - 1; i >= 0; i--) {
            for (let j = afterMiddle.length - 1; j >= 0; j--) {
                rows[i]![j] =
                    beforeMiddle[i] === afterMiddle[j]
                        ? rows[i + 1]![j + 1]! + 1
                        : Math.max(rows[i + 1]![j]!, rows[i]![j + 1]!)
            }
        }
        let i = 0
        let j = 0

        while (i < beforeMiddle.length || j < afterMiddle.length) {
            if (
                i < beforeMiddle.length &&
                j < afterMiddle.length &&
                beforeMiddle[i] === afterMiddle[j]
            ) {
                lines.push({
                    kind: 'same',
                    text: beforeMiddle[i++]!
                })
                j++
            } else if (
                i < beforeMiddle.length &&
                (j === afterMiddle.length || rows[i + 1]![j]! >= rows[i]![j + 1]!)
            ) {
                lines.push({
                    kind: 'removed',
                    text: beforeMiddle[i++]!
                })
            } else {
                lines.push({
                    kind: 'added',
                    text: afterMiddle[j++]!
                })
            }
        }
    }
    for (const text of beforeLines.slice(beforeLines.length - end)) {
        lines.push({
            kind: 'same',
            text
        })
    }
    return {
        lines,
        truncated
    }
}
