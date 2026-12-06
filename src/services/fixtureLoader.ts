import type { SourceProject } from '../types/project'

const FIXTURE_PREFIX = '../../fixtures/example-vue/'

const modules = import.meta.glob<string>(
  '../../fixtures/example-vue/src/**/*.{ts,js,vue,css,json,html,md,jsx,tsx}',
  {
    query: '?raw',
    import: 'default',
  },
)

export async function loadFixtureProject(): Promise<SourceProject> {
  const files = await Promise.all(
    Object.entries(modules).map(async ([path, load]) => ({
      path: path.slice(FIXTURE_PREFIX.length),
      content: await load(),
    })),
  )

  files.sort((a, b) => a.path.localeCompare(b.path))
  return { name: 'Example Vue Project', entry: 'src/main.ts', files }
}
