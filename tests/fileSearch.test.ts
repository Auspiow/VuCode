import { shallowRef } from 'vue'
import { describe, expect, it } from 'vitest'

import { useFileSearch } from '../src/composables/useFileSearch'
import { sourcePath } from '../src/services/projectImport'
import type { SourceProject } from '../src/types/project'

function createSearch() {
  const paths = ['src/App.vue', 'src/app.TS', 'scripts/build.py', 'scripts/app.sh', 'Makefile']
  return useFileSearch(
    shallowRef<SourceProject>({
      name: 'Example',
      entry: null,
      files: paths.map((path) => ({ path, content: '' })),
    }),
  )
}

describe('file type filtering', () => {
  it('matches any checked extension and also applies the path search', () => {
    const search = createSearch()
    search.selectedExtensions.value = ['.ts', '.py']
    expect(search.filteredFiles.value.map(({ path }) => path)).toEqual([
      'src/app.TS',
      'scripts/build.py',
    ])

    search.keyword.value = ' APP '
    expect(search.filteredFiles.value.map(({ path }) => path)).toEqual(['src/app.TS'])

    search.reset()
    expect(search.filteredFiles.value).toHaveLength(5)
    expect(search.searching.value).toBe(false)
  })

  it('includes current types and offers supported extensions with no matches', () => {
    const search = createSearch()
    expect(search.fileTypes.value.slice(0, 5).map(({ count }) => count)).toEqual([1, 1, 1, 1, 1])
    expect(search.fileTypes.value).toContainEqual({ extension: '.rs', count: 0 })

    search.selectedExtensions.value = ['']
    expect(search.filteredFiles.value.map(({ path }) => path)).toEqual(['Makefile'])
  })

  it('admits the newly supported text formats in local imports', () => {
    expect(sourcePath('scripts/main.PY')).toBe('scripts/main.PY')
    expect(sourcePath('src/routes.svelte')).toBe('src/routes.svelte')
    expect(sourcePath('schema.sql')).toBe('schema.sql')
    expect(sourcePath('image.png')).toBeUndefined()
    expect(sourcePath('scripts/credentials.py')).toBeUndefined()
  })
})
