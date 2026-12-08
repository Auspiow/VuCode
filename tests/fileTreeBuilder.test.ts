import { describe, expect, it } from 'vitest'

import { buildFileTree } from '../src/services/fileTreeBuilder'

describe('file tree', () => {
  it('returns no roots for empty input', () => {
    expect(buildFileTree([])).toEqual([])
  })

  it('merges shared prefixes and keeps same-name files distinct', () => {
    const tree = buildFileTree([
      { path: 'src/b/index.ts', content: '' },
      { path: 'src/a/index.ts', content: '' },
    ])
    expect(tree).toEqual([
      {
        kind: 'directory',
        name: 'src',
        path: 'src',
        children: ['a', 'b'].map((name) => ({
          kind: 'directory',
          name,
          path: `src/${name}`,
          children: [{ kind: 'file', name: 'index.ts', path: `src/${name}/index.ts` }],
        })),
      },
    ])
  })
})
