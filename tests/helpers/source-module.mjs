import { readFileSync, existsSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve, relative, isAbsolute } from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const require = createRequire(resolve(root, 'package.json'))

export function loadSource(file, { stubs = {}, globals = {} } = {}) {
    const cache = new Map()
    const environment = {
        fetch() {
            throw new Error('Real network requests are disabled in unit tests.')
        },
        ...globals
    }

    function load(filename) {
        const key = relative(root, filename).replaceAll('\\', '/')
        if (key.startsWith('../') || isAbsolute(key)) {
            throw new Error('Unit test source must stay inside the project.')
        }
        if (Object.hasOwn(stubs, key)) {
            return stubs[key]
        }
        if (key === 'server/utils/prisma.ts') {
            throw new Error('Real database access is disabled in unit tests.')
        }
        if (cache.has(filename)) {
            return cache.get(filename).exports
        }

        const module = {
            exports: {}
        }
        cache.set(filename, module)

        const scopedRequire = specifier => {
            if (Object.hasOwn(stubs, specifier)) {
                return stubs[specifier]
            }

            let target

            if (specifier.startsWith('~~/')) {
                target = resolve(root, specifier.slice(3))
            } else if (specifier.startsWith('~/')) {
                target = resolve(root, 'app', specifier.slice(2))
            } else if (specifier.startsWith('#shared/')) {
                target = resolve(root, 'shared', specifier.slice(8))
            } else if (specifier.startsWith('.')) {
                target = resolve(dirname(filename), specifier)
            } else {
                return require(specifier)
            }

            return load(existsSync(target) ? target : target + '.ts')
        }

        const code = ts.transpileModule(readFileSync(filename, 'utf8'), {
            compilerOptions: {
                target: ts.ScriptTarget.ES2022,
                module: ts.ModuleKind.CommonJS
            }
        }).outputText

        new Function('require', 'module', 'exports', ...Object.keys(environment), code)(
            scopedRequire,
            module,
            module.exports,
            ...Object.values(environment)
        )

        return module.exports
    }

    return load(resolve(root, file))
}
