import { computed, ref } from 'vue'

import type { SourceProject } from '../types/project'

export function useFileSearch(project: SourceProject) {
  const keyword = ref('')

  const normalizedKeyword = computed(() => keyword.value.trim().toLowerCase())

  const searching = computed(() => normalizedKeyword.value.length > 0)

  const filteredFiles = computed(() =>
    project.files.filter(({ path }) => path.toLowerCase().includes(normalizedKeyword.value)),
  )

  return {
    keyword,
    searching,
    filteredFiles,
  }
}
