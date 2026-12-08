import { describe, expect, it } from 'vitest'

import { resolveSpecifier } from '../src/utils/pathResolver'

describe('path resolution', () => {
  const files = new Set(['src/App.vue', 'src/utils/date.ts', 'src/router/index.ts'])

  it.each([
    ['src/main.ts', './App.vue', 'src/App.vue'],
    ['src/main.ts', './utils/date', 'src/utils/date.ts'],
    ['src/main.ts', './router', 'src/router/index.ts'],
    ['src/utils/date.ts', '../App.vue', 'src/App.vue'],
    ['src/main.ts', '@/utils/date', 'src/utils/date.ts'],
  ])('resolves %s importing %s', (source, specifier, target) => {
    expect(resolveSpecifier(source, specifier, files)).toEqual({ target, resolution: 'internal' })
  })

  it('classifies packages and rejects unresolved or out-of-root paths', () => {
    expect(resolveSpecifier('src/main.ts', '@vue/runtime-core', files).resolution).toBe('external')
    for (const specifier of ['./missing.ts', '../../src/App.vue', './App.vue?raw']) {
      expect(resolveSpecifier('src/main.ts', specifier, files)).toEqual({
        target: specifier,
        resolution: 'unresolved',
      })
    }
  })
})
