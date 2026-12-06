import { BlobReader, ZipReader, type FileEntry } from '@zip.js/zip.js'

import type { SourceFile, SourceProject } from '../types/project'

import {
  createSourceProject,
  MAX_FILE_BYTES,
  MAX_PROJECT_BYTES,
  MAX_SOURCE_FILES,
  sourcePath,
} from './projectImport'

const MAX_ZIP_BYTES = 25 * 1024 * 1024
const MAX_ENTRIES = 5000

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

async function readSource(entry: FileEntry, bytesRemaining: number, signal?: AbortSignal) {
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
    { checkSignature: true, signal },
  )

  return { content: content + decoder.decode(), bytesRead }
}

export async function loadZipProject(file: File, signal?: AbortSignal): Promise<SourceProject> {
  signal?.throwIfAborted()
  if (!/\.zip$/i.test(file.name)) throw new Error('Choose a .zip file.')
  if (file.size > MAX_ZIP_BYTES) throw new Error('ZIP files must be 25 MiB or smaller.')

  const archive = new ZipReader(new BlobReader(file))
  const files: SourceFile[] = []
  const paths = new Set<string>()
  let entriesRead = 0
  let bytesRemaining = MAX_PROJECT_BYTES

  try {
    for await (const entry of archive.getEntriesGenerator()) {
      signal?.throwIfAborted()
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

      const { content, bytesRead } = await readSource(entry, bytesRemaining, signal)
      bytesRemaining -= bytesRead
      paths.add(path)
      files.push({ path, content })
    }
  } finally {
    await archive.close()
  }

  signal?.throwIfAborted()

  const archiveName = file.name.slice(0, -4)
  const root = projectRoot(files, archiveName)

  for (const sourceFile of files) {
    sourceFile.path = sourceFile.path.slice(root.length)
  }

  return createSourceProject(archiveName || 'Imported project', files)
}
