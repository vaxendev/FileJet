import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { parse as parseSfc } from '@vue/compiler-sfc'
import { parse as parseTemplate } from '@vue/compiler-dom'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const excluded = new Set([
    '.git',
    'node_modules',
    '.nuxt',
    '.output',
    '.cache',
    '.vercel',
    'dist',
    'storage',
    'src/generated',
    'shared/generated',
    'public/filejet-offline/locales'
])
const exceptions = JSON.parse(readFileSync(resolve(root, '.code-style-exceptions.json'), 'utf8'))
const violations = []
let checked = 0

function inspectScript(file, code, offset = 0) {
    const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
    const lineOf = position => {
        return source.getLineAndCharacterOfPosition(position).line
    }
    const report = (node, message) => {
        violations.push(`${file}:${offset + lineOf(node.getStart(source)) + 1}: ${message}`)
    }
    function visit(node) {
        if (ts.isArrowFunction(node) && !ts.isBlock(node.body)) {
            report(node, 'Fonksiyon gövdesini parantezli ve çok satırlı yazın.')
        }
        if (ts.isVariableDeclarationList(node) && node.declarations.length > 1) {
            report(node, 'Değişkenleri ayrı declaration ile tanımlayın.')
        }
        if (ts.isConditionalExpression(node)) {
            const unwrap = expression => {
                while (ts.isParenthesizedExpression(expression)) {
                    expression = expression.expression
                }
                return expression
            }
            if (
                ts.isConditionalExpression(unwrap(node.whenTrue)) ||
                ts.isConditionalExpression(unwrap(node.whenFalse))
            ) {
                report(node, 'İç içe ternary ifadelerini açık koşullara ayırın.')
            }
        }
        if (
            ts.isBlock(node) &&
            node.statements.length &&
            lineOf(node.getStart(source)) === lineOf(node.end)
        ) {
            report(node, 'Blok gövdesini birden fazla satıra ayırın.')
        }
        if (
            ((ts.isObjectLiteralExpression(node) && node.properties.length) ||
                (ts.isTypeLiteralNode(node) && node.members.length)) &&
            lineOf(node.getStart(source)) === lineOf(node.end)
        ) {
            report(node, 'Nesne veya tip tanımını birden fazla satıra ayırın.')
        }
        if (ts.isIfStatement(node)) {
            if (!ts.isBlock(node.thenStatement)) {
                report(node, 'If gövdesinde süslü parantez kullanın.')
            }
            if (
                node.elseStatement &&
                !ts.isBlock(node.elseStatement) &&
                !ts.isIfStatement(node.elseStatement)
            ) {
                report(node, 'Else gövdesinde süslü parantez kullanın.')
            }
        }
        if (
            (ts.isForStatement(node) ||
                ts.isForInStatement(node) ||
                ts.isForOfStatement(node) ||
                ts.isWhileStatement(node) ||
                ts.isDoStatement(node)) &&
            !ts.isBlock(node.statement)
        ) {
            report(node, 'Döngü gövdesinde süslü parantez kullanın.')
        }
        if (
            (ts.isVariableStatement(node) ||
                ts.isExpressionStatement(node) ||
                ts.isReturnStatement(node) ||
                ts.isThrowStatement(node) ||
                ts.isPropertySignature(node)) &&
            node.getText(source).endsWith(';')
        ) {
            report(node, 'Noktalı virgülü kaldırın.')
        }
        ts.forEachChild(node, visit)
    }
    visit(source)
}

function inspectTemplate(file, content) {
    const ast = parseTemplate(content)
    function visit(node, sensitive = false) {
        sensitive ||=
            ['pre', 'textarea'].includes(node.tag) ||
            node.props?.some(prop => {
                return (
                    prop.type === 6 &&
                    prop.name === 'class' &&
                    /whitespace-(pre|break-spaces)/.test(prop.value?.content ?? '')
                )
            })
        if (
            node.type === 1 &&
            !sensitive &&
            node.children.length &&
            node.loc.start.line === node.loc.end.line
        ) {
            const allowed = exceptions.some(exception => {
                return exception.file === file && exception.source === node.loc.source
            })
            if (!allowed) {
                violations.push(
                    `${file}:${node.loc.start.line}: Template elementini satırlara ayırın.`
                )
            }
        }
        for (const child of node.children ?? []) {
            visit(child, sensitive)
        }
    }
    visit(ast)
}

function walk(directory) {
    for (const entry of readdirSync(directory, {
        withFileTypes: true
    })) {
        const filename = resolve(directory, entry.name)
        const file = relative(root, filename).replaceAll('\\', '/')
        if (statSync(filename).isDirectory()) {
            if (!excluded.has(file)) {
                walk(filename)
            }
            continue
        }
        if (!/\.(?:[cm]?[jt]s|vue|html)$/.test(file)) {
            continue
        }
        const source = readFileSync(filename, 'utf8')
        checked++
        if (file.endsWith('.vue')) {
            const { descriptor, errors } = parseSfc(source, {
                filename: file
            })
            if (errors.length) {
                violations.push(`${file}: ${errors.join(', ')}`)
            }
            for (const block of [descriptor.script, descriptor.scriptSetup].filter(Boolean)) {
                inspectScript(file, block.content, block.loc.start.line - 1)
            }
            if (descriptor.template) {
                inspectTemplate(file, descriptor.template.content)
            }
        } else if (file.endsWith('.html')) {
            for (const match of source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
                inspectScript(file, match[1])
            }
        } else {
            inspectScript(file, source)
        }
    }
}

walk(root)
if (violations.length) {
    console.error(violations.join('\n'))
    process.exitCode = 1
} else {
    console.log(`${checked} kaynak dosyası kontrol edildi; kodlama standardı ihlali bulunmadı.`)
}
