import { describe, expect, it } from 'vitest'

import { analyzeDependencies } from '../src/services/dependencyAnalyzer'
import {
  createDependencyGraph,
  ENTRY_NODE_ID,
  MAX_GRAPH_FILES,
  toGraph,
} from '../src/utils/graphAdapter'

const result = analyzeDependencies([
  { path: 'src/main.ts', content: "import './views/page'; import type { T } from './types'" },
  {
    path: 'src/views/page.ts',
    content: "import '../shared/state'; import type { T } from '../types'",
  },
  { path: 'src/shared/state.ts', content: "import '../views/page'; import '../types'" },
  { path: 'src/types.ts', content: 'export interface T {}' },
  { path: 'src-extra/tool.ts', content: "import '../src/main'" },
  { path: 'test.ts', content: "import './src/types'" },
])
const dependencies = createDependencyGraph(result, 'src/main.ts')

describe('dependency graph layout', () => {
  it('points at the actual entry and keeps reachable dependencies above other files', () => {
    const layout = toGraph(dependencies, 'project', null)
    const row = (id: string) => layout.nodes.find((node) => node.id === id)!.position.y
    expect(row(ENTRY_NODE_ID)).toBeLessThan(row('src/main.ts'))
    expect(layout.edges).toContainEqual(
      expect.objectContaining({
        source: ENTRY_NODE_ID,
        target: 'src/main.ts',
      }),
    )
    expect(row('src/main.ts')).toBeLessThan(row('src/views/page.ts'))
    expect(row('src/views/page.ts')).toBe(row('src/shared/state.ts'))
    expect(row('src/shared/state.ts')).toBeLessThan(row('src/types.ts'))
    expect(row('src/types.ts')).toBeLessThan(row('src-extra/tool.ts'))
    expect(
      layout.edges.find(
        ({ source, target }) => source === 'src/views/page.ts' && target === 'src/shared/state.ts',
      )?.class,
    ).toBe('cycle-edge')
    expect(
      layout.edges.find(
        ({ source, target }) => source === 'src/main.ts' && target === 'src/types.ts',
      )?.class,
    ).toBe('type-edge')
  })

  it('limits the entry, file and folder views to their own files and links', () => {
    expect(toGraph(dependencies, 'entry', null).fileCount).toBe(4)
    const fileView = toGraph(dependencies, 'file', 'src/views/page.ts')
    expect(fileView.fileCount).toBe(4)
    expect(fileView.nodes.map(({ id }) => id)).not.toContain('src-extra/tool.ts')

    const folderView = toGraph(dependencies, 'folder', 'src/')
    expect(folderView.fileCount).toBe(4)
    expect(
      folderView.edges.every(
        ({ source, target }) =>
          (source === ENTRY_NODE_ID || source.startsWith('src/')) && target.startsWith('src/'),
      ),
    ).toBe(true)
    expect(toGraph(dependencies, 'folder', '').fileCount).toBe(1)
    expect(
      toGraph(dependencies, 'file', 'test.ts').edges.some(({ source }) => source === ENTRY_NODE_ID),
    ).toBe(false)
  })

  it('applies the file cap to a scope and omits the entry marker if the project has no entry', () => {
    const files = Array.from({ length: MAX_GRAPH_FILES + 1 }, (_, index) => ({
      path: `file-${index}.ts`,
      content: '',
    }))
    const graph = createDependencyGraph(analyzeDependencies(files), 'missing.ts')
    expect(toGraph(graph, 'project', null)).toEqual({
      nodes: [],
      edges: [],
      fileCount: MAX_GRAPH_FILES + 1,
    })
    const fileView = toGraph(graph, 'file', 'file-0.ts')
    expect(fileView.fileCount).toBe(1)
    expect(fileView.nodes.map(({ id }) => id)).not.toContain(ENTRY_NODE_ID)
  })
})
