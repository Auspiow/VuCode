import { computed, onScopeDispose, ref, shallowRef } from 'vue'

import { loadFixtureProject } from '../services/fixtureLoader'
import { loadFolderProject } from '../services/folderProjectLoader'
import type { SourceProject } from '../types/project'

type ProjectReader = (signal: AbortSignal) => Promise<SourceProject>

export function useProjectImport() {
  const project = shallowRef<SourceProject | null>(null)
  const workspaceKey = ref(0)
  const isExample = ref(false)
  const label = ref('')
  const progress = ref<{ done: number; total: number } | null>(null)
  const error = ref('')
  let current: AbortController | undefined

  const status = computed(() => {
    const count = progress.value
    return count ? `${label.value} ${count.done} / ${count.total}` : label.value
  })

  function cancel() {
    current?.abort()
    current = undefined
    label.value = ''
    progress.value = null
    error.value = ''
  }

  async function run(message: string, read: ProjectReader, example = false) {
    cancel()
    const controller = new AbortController()
    const { signal } = controller
    current = controller
    label.value = message

    try {
      const nextProject = await read(signal)
      if (signal.aborted) return

      project.value = nextProject
      isExample.value = example
      workspaceKey.value++
    } catch (cause) {
      if (signal.aborted) return

      error.value = cause instanceof Error ? cause.message : 'Could not read the project.'
    } finally {
      if (current === controller) {
        current = undefined
        label.value = ''
        progress.value = null
      }
    }
  }

  function importFolder(files: readonly File[]) {
    return run('Reading folder…', (signal) =>
      loadFolderProject(files, signal, (done, total) => {
        progress.value = { done, total }
      }),
    )
  }

  function importZip(file: File) {
    return run('Reading ZIP…', async (signal) => {
      const { loadZipProject } = await import('../services/zipProjectLoader')
      return loadZipProject(file, signal)
    })
  }

  function importExample() {
    return run('Loading example…', loadFixtureProject, true)
  }

  function clearProject() {
    cancel()
    project.value = null
  }

  onScopeDispose(cancel)

  return {
    project,
    isExample,
    workspaceKey,
    status,
    error,
    importFolder,
    importZip,
    importExample,
    clearProject,
    cancel,
  }
}
