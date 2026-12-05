import type { SourceFile, SourceProject } from '../types/project'
import {
  createSourceProject,
  MAX_FILE_BYTES,
  MAX_PROJECT_BYTES,
  MAX_SOURCE_FILES,
  sourcePath,
} from './projectImport'

export async function loadFolderProject(pickedFiles: readonly File[]): Promise<SourceProject> {
  const firstPath = pickedFiles[0]?.webkitRelativePath ?? ''
  const rootSeparator = firstPath.indexOf('/')
  if (rootSeparator < 1) throw new Error('Choose a project folder.')

  const name = firstPath.slice(0, rootSeparator)
  const prefix = name + '/'
  const files: SourceFile[] = []
  let totalBytes = 0

  for (const file of pickedFiles) {
    if (!file.webkitRelativePath.startsWith(prefix)) {
      throw new Error('Choose one project folder at a time.')
    }

    const path = sourcePath(file.webkitRelativePath.slice(prefix.length))
    if (!path) continue

    if (file.size > MAX_FILE_BYTES) {
      throw new Error('A source file exceeds the 512 KiB file limit.')
    }

    if (files.length >= MAX_SOURCE_FILES) {
      throw new Error('The folder contains more than 1,000 source files.')
    }

    totalBytes += file.size
    if (totalBytes > MAX_PROJECT_BYTES) {
      throw new Error('Source files exceed the 10 MiB project limit.')
    }

    files.push({ path, content: await file.text() })
  }

  return createSourceProject(name, files)
}
