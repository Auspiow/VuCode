import type { SourceProject } from '../types/project'

const FIXTURE_PREFIX = '../../fixtures/example-vue/'

const modules = import.meta.glob<string>(
  '../../fixtures/example-vue/src/**/*.{ts,js,vue,css,json,html,md}',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
)

export function loadFixtureProject(): SourceProject {
  const files = Object.entries(modules)
    .map(([path, content]) => ({
      path: path.slice(FIXTURE_PREFIX.length),
      content,
    }))
    .sort((a, b) => a.path.localeCompare(b.path))

  return {
    name: 'Example Vue Project',
    entry: 'src/main.ts',
    files,
  }
}
