import type { SourceProject } from '../types/project'

const prefix = '../../fixtures/example-vue/'

const modules = import.meta.glob<string>(
  '../../fixtures/example-vue/src/**/*.{ts,js,vue,css,json}',
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
)

export const demoProject: SourceProject = {
  name: 'Example Vue Project',
  entry: 'src/main.ts',

  files: Object.entries(modules)
    .map(([path, content]) => ({
      path: path.slice(prefix.length),
      content,
    }))
    .sort((a, b) => a.path.localeCompare(b.path)),
}