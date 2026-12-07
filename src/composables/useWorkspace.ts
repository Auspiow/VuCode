import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import type { SourceFile, SourceProject } from '../types/project'

export function useWorkspace(project: SourceProject) {
  const route = useRoute()
  const router = useRouter()
  const filesByPath = new Map(project.files.map((file) => [file.path, file]))
  const entryPath =
    (project.entry && filesByPath.has(project.entry) ? project.entry : project.files[0]?.path) ??
    null

  const openedPaths = ref<string[]>([])
  const selectedPath = computed(() => {
    const path = route.query.file
    // An empty query value represents a workspace with every tab closed.
    if (path === '') return null
    if (typeof path === 'string' && filesByPath.has(path)) return path
    return entryPath
  })
  const selectedFile = computed(() =>
    selectedPath.value === null ? undefined : filesByPath.get(selectedPath.value),
  )

  watch(
    selectedPath,
    (path) => {
      if (path !== null && !openedPaths.value.includes(path)) {
        openedPaths.value.push(path)
      }
    },
    { immediate: true },
  )

  // Keep the order of openedPaths rather than the project's file order.
  const openedFiles = computed(() =>
    openedPaths.value
      .map((path) => filesByPath.get(path))
      .filter((file): file is SourceFile => file !== undefined),
  )

  function openFile(path: string) {
    if (!filesByPath.has(path) || path === selectedPath.value) return
    void router.push({ query: { ...route.query, file: path }, hash: route.hash })
  }

  async function closeFile(path: string) {
    const index = openedPaths.value.indexOf(path)
    if (index === -1) return

    if (selectedPath.value === path) {
      const nextPath = openedPaths.value[index + 1] ?? openedPaths.value[index - 1] ?? ''
      await router.replace({ query: { ...route.query, file: nextPath }, hash: route.hash })
      if (selectedPath.value === path) return
    }

    openedPaths.value = openedPaths.value.filter((openedPath) => openedPath !== path)
  }

  return {
    openedPaths,
    openedFiles,
    selectedPath,
    selectedFile,
    openFile,
    closeFile,
  }
}
