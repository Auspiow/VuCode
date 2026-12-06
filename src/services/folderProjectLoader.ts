import type { SourceFile, SourceProject } from '../types/project'
import {
  createSourceProject,
  MAX_FILE_BYTES,
  MAX_PROJECT_BYTES,
  MAX_SOURCE_FILES,
  sourcePath,
} from './projectImport'

export async function loadFolderProject(
  pickedFiles: readonly File[],
  signal?: AbortSignal,
  onProgress?: (done: number, total: number) => void,
): Promise<SourceProject> {
  signal?.throwIfAborted()

  const firstPath = pickedFiles[0]?.webkitRelativePath ?? ''
  const rootSeparator = firstPath.indexOf('/')
  if (rootSeparator < 1) throw new Error('Choose a project folder.')

  const name = firstPath.slice(0, rootSeparator)
  const prefix = name + '/'
  const candidates = new Map<string, File>()
  let totalBytes = 0

  for (const file of pickedFiles) {
    if (!file.webkitRelativePath.startsWith(prefix)) {
      throw new Error('Choose one project folder at a time.')
    }

    const path = sourcePath(file.webkitRelativePath.slice(prefix.length))
    if (!path) continue

    if (candidates.has(path)) throw new Error(`The folder contains a duplicate file path: ${path}`)
    if (file.size > MAX_FILE_BYTES) {
      throw new Error('A source file exceeds the 512 KiB file limit.')
    }
    if (candidates.size >= MAX_SOURCE_FILES) {
      throw new Error('The folder contains more than 1,000 source files.')
    }

    totalBytes += file.size
    if (totalBytes > MAX_PROJECT_BYTES) {
      throw new Error('Source files exceed the 10 MiB project limit.')
    }

    candidates.set(path, file)
  }

  if (candidates.size === 0) throw new Error('No supported source files found.')

  const files: SourceFile[] = []
  onProgress?.(0, candidates.size)

  for (const [path, file] of candidates) {
    signal?.throwIfAborted()
    const content = await file.text()
    signal?.throwIfAborted()

    files.push({ path, content })
    onProgress?.(files.length, candidates.size)
  }

  return createSourceProject(name, files)
}
