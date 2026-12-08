import { describe, expect, it, vi } from 'vitest'

import { downloadAnalysis, serializeAnalysis } from '../src/services/analysisExporter'
import { analyzeDependencies } from '../src/services/dependencyAnalyzer'
import { parseModuleReferences } from '../src/services/importParser'
import { createDependencyGraph, toGraph } from '../src/utils/graphAdapter'

describe('dependency analysis', () => {
  it('ignores comments and string literals', () => {
    const parsed = parseModuleReferences({
      path: 'a.ts',
      content: `// import './fake'\nconst text = "import './fake'"\nimport './real'`,
    })
    expect(parsed.references.map(({ specifier }) => specifier)).toEqual(['./real'])
  })

  it('finds type, runtime and unresolved references in Vue scripts', () => {
    const result = analyzeDependencies([
      {
        path: 'App.vue',
        content: `<script setup lang="ts">import type { T } from './types'\nimport './main.css'\nexport * from './missing'</script>`,
      },
      { path: 'types.ts', content: 'export interface T {}' },
      { path: 'main.css', content: '' },
    ])

    expect(result.edges.map(({ target, kind, resolution }) => [target, kind, resolution])).toEqual([
      ['types.ts', 'type', 'internal'],
      ['main.css', 'runtime', 'internal'],
      ['./missing', 're-export', 'unresolved'],
    ])
  })

  it('draws one arrow per direction and gives self-imports their own loop', () => {
    const result = analyzeDependencies([
      { path: 'a.ts', content: "import './b'; import './b'; export * from './b'; import './a'" },
      { path: 'b.ts', content: "import './a'; import 'vue'" },
    ])

    expect(result.edges).toHaveLength(5)
    expect(toGraph(createDependencyGraph(result, null), 'project', null).edges).toMatchObject([
      { source: 'a.ts', target: 'b.ts', sourceHandle: 'right', targetHandle: 'left' },
      { source: 'a.ts', target: 'a.ts', type: 'loop' },
      { source: 'b.ts', target: 'a.ts', sourceHandle: 'left', targetHandle: 'right' },
    ])
  })

  it('exports only the versioned analysis fields', () => {
    const empty = { nodes: [], edges: [], diagnostics: [] }
    expect(analyzeDependencies([])).toEqual(empty)
    const result = { ...empty, source: 'omit this', notes: 'and this' }
    expect(JSON.parse(serializeAnalysis(result))).toEqual({ schemaVersion: 1, ...empty })
  })

  it('downloads the JSON through a temporary object URL', async () => {
    const result = analyzeDependencies([{ path: 'src/main.ts', content: 'export {}' }])
    const link = { href: '', download: '', click: vi.fn(), remove: vi.fn() }
    const append = vi.fn()
    vi.stubGlobal('document', { createElement: () => link, body: { append } })
    vi.stubGlobal('window', { setTimeout: (callback: () => void) => callback() })
    const createUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:analysis')
    const revokeUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})

    try {
      downloadAnalysis(result)
      expect(link).toMatchObject({ href: 'blob:analysis', download: 'vucode-analysis.json' })
      expect(append).toHaveBeenCalledWith(link)
      expect(link.click).toHaveBeenCalledOnce()
      expect(link.remove).toHaveBeenCalledOnce()
      expect(revokeUrl).toHaveBeenCalledWith('blob:analysis')
      const blob = createUrl.mock.calls[0]?.[0]
      expect(await blob?.text()).toBe(serializeAnalysis(result))
    } finally {
      vi.restoreAllMocks()
      vi.unstubAllGlobals()
    }
  })
})
