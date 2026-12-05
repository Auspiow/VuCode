import { BlobReader, ZipReader, type FileEntry } from '@zip.js/zip.js'

import type { SourceFile, SourceProject } from '../types/project'

const MAX_ZIP_BYTES = 25 * 1024 * 1024
const MAX_FILE_BYTES = 512 * 1024
const MAX_PROJECT_BYTES = 10 * 1024 * 1024
const MAX_ENTRIES = 5000
const MAX_SOURCE_FILES = 1000

const ignoredDirectories = new Set(['node_modules', 'dist', 'coverage', '__macosx'])
const textExtension =
  /\.(vue|tsx?|jsx?|[cm][jt]s|css|scss|less|jsonc?|html?|mdx?|txt|ya?ml|toml|lock)$/i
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

function sourcePath(filename: string): string | undefined {
  const path = filename.replaceAll('\\', '/')
  const parts = path.split('/')
  const directories = parts.slice(0, -1)

  if (
    path.length > 1024 ||
    parts.length > 24 ||
    parts.some((part) => !part || part.startsWith('.') || /[:\u0000-\u001f]/.test(part)) ||
    directories.some((part) => ignoredDirectories.has(part.toLowerCase())) ||
    !textExtension.test(path)
  ) {
    return undefined
  }

  return path
}

function projectRoot(files: SourceFile[], archiveName: string): string {
  const directory = files[0]?.path.split('/')[0]
  if (!directory || directory.toLowerCase() === 'src') return ''

  const prefix = `${directory}/`
  if (!files.every(({ path }) => path.startsWith(prefix))) return ''

  const looksLikeProjectRoot =
    directory === archiveName ||
    files.some(({ path }) => path === `${prefix}package.json` || path.startsWith(`${prefix}src/`))

  return looksLikeProjectRoot ? prefix : ''
}

async function readSource(entry: FileEntry, bytesRemaining: number) {
  const limit = Math.min(MAX_FILE_BYTES, bytesRemaining)
  const limitMessage =
    limit < MAX_FILE_BYTES
      ? 'Source files exceed the 10 MiB project limit.'
      : 'A source file exceeds the 512 KiB file limit.'

  if (entry.uncompressedSize > limit) throw new Error(limitMessage)

  const decoder = new TextDecoder()
  let bytesRead = 0
  let content = ''

  await entry.getData(
    new WritableStream<Uint8Array>({
      write(chunk) {
        bytesRead += chunk.byteLength
        if (bytesRead > limit) throw new Error(limitMessage)

        content += decoder.decode(chunk, { stream: true })
      },
    }),
    { checkSignature: true },
  )

  return { content: content + decoder.decode(), bytesRead }
}

export async function loadZipProject(file: File): Promise<SourceProject> {
  if (!/\.zip$/i.test(file.name)) throw new Error('Choose a .zip file.')
  if (file.size > MAX_ZIP_BYTES) throw new Error('ZIP files must be 25 MiB or smaller.')

  const archive = new ZipReader(new BlobReader(file))
  const files: SourceFile[] = []
  const paths = new Set<string>()
  let entriesRead = 0
  let bytesRemaining = MAX_PROJECT_BYTES

  try {
    for await (const entry of archive.getEntriesGenerator()) {
      entriesRead++
      if (entriesRead > MAX_ENTRIES) throw new Error('The ZIP contains more than 5,000 entries.')
      if (entry.directory || entry.symlink) continue

      const path = sourcePath(entry.filename)
      if (!path) continue
      if (entry.encrypted) throw new Error('Password-protected ZIP entries are unsupported.')
      if (paths.has(path)) throw new Error(`The ZIP contains a duplicate file path: ${path}`)
      if (files.length >= MAX_SOURCE_FILES) {
        throw new Error('The ZIP contains more than 1,000 source files.')
      }

      const { content, bytesRead } = await readSource(entry, bytesRemaining)
      bytesRemaining -= bytesRead
      paths.add(path)
      files.push({ path, content })
    }
  } finally {
    await archive.close()
  }

  const archiveName = file.name.slice(0, -4)
  const root = projectRoot(files, archiveName)

  for (const sourceFile of files) {
    sourceFile.path = sourceFile.path.slice(root.length)
  }

  files.sort((a, b) => a.path.localeCompare(b.path))

  const [firstFile] = files
  if (!firstFile) throw new Error('The ZIP contains no supported source files.')

  const entry = entryCandidates.find((path) => paths.has(root + path)) ?? firstFile.path

  return {
    name: archiveName || 'Imported project',
    entry,
    files,
  }
}
