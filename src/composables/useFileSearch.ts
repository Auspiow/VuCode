import { computed, ref, type Ref } from 'vue'

import type { SourceProject } from '../types/project'

export function useFileSearch(project: Readonly<Ref<SourceProject | null>>) {
  const keyword = ref('')

  const normalizedKeyword = computed(() => keyword.value.trim().toLowerCase())

  const searching = computed(() => normalizedKeyword.value.length > 0)

  const filteredFiles = computed(
    () =>
      project.value?.files.filter(({ path }) =>
        path.toLowerCase().includes(normalizedKeyword.value),
      ) ?? [],
  )

  return {
    keyword,
    searching,
    filteredFiles,
  }
}
