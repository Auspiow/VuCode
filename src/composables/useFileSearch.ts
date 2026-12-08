import { computed, ref, type Ref } from 'vue'

import type { SourceProject } from '../types/project'
import { getFileExtension, supportedSourceExtensions } from '../utils/fileExtensions'

export function useFileSearch(project: Readonly<Ref<SourceProject | null>>) {
  const keyword = ref('')
  const selectedExtensions = ref<string[]>([])

  const normalizedKeyword = computed(() => keyword.value.trim().toLowerCase())

  const filesWithExtensions = computed(() =>
    (project.value?.files ?? []).map((file) => ({
      file,
      extension: getFileExtension(file.path),
    })),
  )
  const fileTypes = computed(() => {
    const counts = new Map<string, number>(supportedSourceExtensions.map((value) => [value, 0]))
    for (const { extension } of filesWithExtensions.value) {
      counts.set(extension, (counts.get(extension) ?? 0) + 1)
    }
    return [...counts]
      .map(([extension, count]) => ({ extension, count }))
      .sort(
        (a, b) =>
          Number(b.count > 0) - Number(a.count > 0) || a.extension.localeCompare(b.extension),
      )
  })
  const selectedTypes = computed(() => new Set(selectedExtensions.value))
  const searching = computed(() => Boolean(normalizedKeyword.value || selectedTypes.value.size))

  const filteredFiles = computed(() =>
    filesWithExtensions.value
      .filter(
        (entry) =>
          (!selectedTypes.value.size || selectedTypes.value.has(entry.extension)) &&
          entry.file.path.toLowerCase().includes(normalizedKeyword.value),
      )
      .map(({ file }) => file),
  )

  function reset() {
    keyword.value = ''
    selectedExtensions.value = []
  }

  return {
    keyword,
    selectedExtensions,
    fileTypes,
    searching,
    filteredFiles,
    reset,
  }
}
