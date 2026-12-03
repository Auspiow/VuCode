import { computed, ref } from 'vue'

import type { SourceFile, SourceProject } from '../types/project'

export function useWorkspace(project: SourceProject) {
  const initialPath =
    project.files.find((file) => file.path === project.entry)?.path ??
    project.files[0]?.path ??
    null

  const openedPaths = ref<string[]>(initialPath === null ? [] : [initialPath])

  const selectedPath = ref<string | null>(initialPath)

  const selectedFile = computed(() =>
    project.files.find((file) => file.path === selectedPath.value),
  )

  // Keep the order of openedPaths rather than the project's file order.
  const openedFiles = computed(() =>
    openedPaths.value
      .map((path) => project.files.find((file) => file.path === path))
      .filter((file): file is SourceFile => file !== undefined),
  )

  function openFile(path: string) {
    if (!project.files.some((file) => file.path === path)) return

    if (!openedPaths.value.includes(path)) {
      openedPaths.value.push(path)
    }

    selectedPath.value = path
  }

  function selectFile(path: string) {
    if (openedPaths.value.includes(path)) {
      selectedPath.value = path
    }
  }

  function closeFile(path: string) {
    const index = openedPaths.value.indexOf(path)
    if (index === -1) return

    openedPaths.value.splice(index, 1)

    if (selectedPath.value === path) {
      selectedPath.value = openedPaths.value[index] ?? openedPaths.value[index - 1] ?? null
    }
  }

  return {
    openedPaths,
    openedFiles,
    selectedPath,
    selectedFile,
    openFile,
    selectFile,
    closeFile,
  }
}
