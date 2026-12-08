import type { SourceFile, SourceProject } from '../types/project'
import { getFileExtension, supportedSourceExtensions } from '../utils/fileExtensions'

export const MAX_FILE_BYTES = 512 * 1024
export const MAX_PROJECT_BYTES = 10 * 1024 * 1024
export const MAX_SOURCE_FILES = 1000

const ignoredDirectories = new Set([
  'node_modules',
  'dist',
  'build',
  'coverage',
  'vendor',
  '__macosx',
])
const sensitiveName =
  /(^|[._-])(secrets?|credentials?|passwords?|private[._-]?keys?)([._-]|$)|^tokens?\.(jsonc?|ya?ml|toml|txt)$/i
const textExtensions = new Set(supportedSourceExtensions)

const entryCandidates = [
  'src/main.ts',
  'src/main.js',
  'src/main.tsx',
  'src/main.jsx',
  'main.ts',
  'main.js',
  'main.tsx',
  'main.jsx',
  'index.html',
]

export function sourcePath(filename: string): string | undefined {
  const path = filename.replaceAll('\\', '/')
  const parts = path.split('/')
  const directories = parts.slice(0, -1)
  const name = parts.at(-1) ?? ''

  if (
    path.length > 1024 ||
    parts.length > 24 ||
    parts.some((part) => !part || part.startsWith('.') || /[:\u0000-\u001f]/.test(part)) ||
    directories.some((part) => ignoredDirectories.has(part.toLowerCase())) ||
    sensitiveName.test(name) ||
    !textExtensions.has(getFileExtension(name))
  ) {
    return undefined
  }

  return path
}

export function createSourceProject(name: string, files: SourceFile[]): SourceProject {
  files.sort((a, b) => a.path.localeCompare(b.path))

  if (files.length === 0) throw new Error('No supported source files found.')

  const entry =
    entryCandidates.find((candidate) => files.some(({ path }) => path === candidate)) ?? null

  return { name, entry, files }
}
