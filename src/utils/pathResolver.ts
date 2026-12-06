import type { Resolution } from '../types/project'

interface ResolvedSpecifier {
  target: string
  resolution: Resolution
}

const extensions = [
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mts',
  '.cts',
  '.mjs',
  '.cjs',
  '.vue',
  '.json',
  '.css',
  '.html',
  '.md',
]

function normalizePath(path: string): string | null {
  const segments: string[] = []

  for (const segment of path.split('/')) {
    if (!segment || segment === '.') continue

    if (segment === '..') {
      if (segments.length === 0) return null
      segments.pop()
    } else {
      segments.push(segment)
    }
  }

  return segments.join('/')
}

export function resolveSpecifier(
  source: string,
  specifier: string,
  paths: ReadonlySet<string>,
): ResolvedSpecifier {
  const unresolved: ResolvedSpecifier = { target: specifier, resolution: 'unresolved' }

  if (!specifier || /[?#\\]/.test(specifier) || /^(?:\/|~|[a-z][a-z0-9+.-]*:)/i.test(specifier)) {
    return unresolved
  }

  let raw: string
  if (specifier.startsWith('@/')) {
    raw = `src/${specifier.slice(2)}`
  } else if (/^\.{1,2}(?:\/|$)/.test(specifier)) {
    const parent = source.slice(0, source.lastIndexOf('/') + 1)
    raw = parent + specifier
  } else {
    return { target: specifier, resolution: 'external' }
  }

  const base = normalizePath(raw)
  if (base === null) return unresolved

  const candidates: string[] = []
  if (base && !raw.endsWith('/')) {
    candidates.push(base, ...extensions.map((extension) => base + extension))
  }

  const directory = base ? base + '/' : ''
  candidates.push(...extensions.map((extension) => `${directory}index${extension}`))

  const target = candidates.find((path) => paths.has(path))
  return target === undefined ? unresolved : { target, resolution: 'internal' }
}
