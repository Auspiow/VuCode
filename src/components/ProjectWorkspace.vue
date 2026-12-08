<script setup lang="ts">
import {
  defineAsyncComponent,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
} from 'vue'

import CodeViewer from './CodeViewer.vue'
import DependencyInspector from './DependencyInspector.vue'
import FileList from './FileList.vue'
import FileTabs from './FileTabs.vue'
import LearningNotes from './LearningNotes.vue'

import { useWorkspace } from '../composables/useWorkspace'
import {
  MIN_PANE_WIDTH,
  useWorkspaceResize,
  type PaneWidths,
} from '../composables/useWorkspaceResize'
import type { AnalysisResult, SourceFile, SourceProject } from '../types/project'
import { downloadAnalysis } from '../services/analysisExporter'

const DependencyGraph = defineAsyncComponent(() => import('./DependencyGraph.vue'))

const props = defineProps<{
  project: SourceProject
  isExample: boolean
  filteredFiles: SourceFile[]
  searching: boolean
}>()

const paneWidths = defineModel<Partial<PaneWidths>>('paneWidths', { required: true })
const workspace = useTemplateRef<HTMLElement>('workspace')
const exportDialog = useTemplateRef<HTMLDialogElement>('exportDialog')
const { drag, widths, maxWidths, paneStyles, startDrag, resizeWithKeyboard } = useWorkspaceResize(
  workspace,
  paneWidths,
)

const { openedFiles, selectedPath, selectedFile, openFile, closeFile } = useWorkspace(props.project)

const views = [
  { id: 'code', label: 'Code' },
  { id: 'graph', label: 'Dependency Graph' },
  { id: 'notes', label: 'Notes' },
] as const
type View = (typeof views)[number]['id']
const activeView = ref<View>('code')
const graphOpened = ref(false)
const notesOpened = ref(false)

function showView(view: View) {
  activeView.value = view
  if (view === 'graph') graphOpened.value = true
  if (view === 'notes') notesOpened.value = true
}

function navigateViews(event: KeyboardEvent, index: number) {
  const last = views.length - 1
  const nextIndex = {
    ArrowLeft: (index + last) % views.length,
    ArrowRight: (index + 1) % views.length,
    Home: 0,
    End: last,
  }[event.key]
  const nextView = nextIndex === undefined ? undefined : views[nextIndex]
  if (!nextView) return

  event.preventDefault()
  showView(nextView.id)
  workspace.value?.querySelector<HTMLElement>(`#workspace-tab-${nextView.id}`)?.focus()
}

function selectFromTree(path: string) {
  if (activeView.value === 'graph') showView('code')
  openFile(path)
}

const analysis = shallowRef<AnalysisResult>()
const analysisError = ref('')
let worker: Worker | undefined

function exportAnalysis() {
  const result = analysis.value
  if (result) downloadAnalysis(result)
  exportDialog.value?.close()
}

function stopAnalysis() {
  worker?.terminate()
  worker = undefined
}

function showAnalysisError() {
  analysisError.value = 'Could not analyze project dependencies.'
  stopAnalysis()
}

onMounted(() => {
  try {
    worker = new Worker(new URL('../workers/dependencyAnalysis.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = ({ data }: MessageEvent<AnalysisResult>) => {
      analysis.value = data
      stopAnalysis()
    }
    worker.onerror = showAnalysisError
    worker.onmessageerror = showAnalysisError
    worker.postMessage(props.project.files)
  } catch {
    showAnalysisError()
  }
})

onBeforeUnmount(stopAnalysis)
</script>

<template>
  <div ref="workspace" class="workspace" :class="{ 'is-resizing': drag }" :style="paneStyles">
    <aside id="workspace-files" class="sidebar">
      <FileList
        :files="filteredFiles"
        :selected-path="selectedPath"
        :searching="searching"
        @select="selectFromTree"
      />
    </aside>

    <div
      class="workspace-divider"
      :class="{ 'is-active': drag?.pane === 'files' }"
      role="separator"
      tabindex="0"
      aria-label="Resize file explorer"
      aria-controls="workspace-files"
      aria-orientation="vertical"
      :aria-valuemin="MIN_PANE_WIDTH"
      :aria-valuemax="maxWidths.files"
      :aria-valuenow="widths.files"
      :aria-valuetext="`${widths.files} pixels`"
      @pointerdown="startDrag($event, 'files')"
      @keydown="resizeWithKeyboard($event, 'files')"
    ></div>

    <div class="workspace-main">
      <div class="workspace-toolbar">
        <div class="workspace-tabs" role="tablist" aria-label="Workspace views">
          <button
            v-for="(view, index) in views"
            :id="`workspace-tab-${view.id}`"
            :key="view.id"
            type="button"
            role="tab"
            :aria-selected="activeView === view.id"
            :aria-controls="`workspace-panel-${view.id}`"
            :tabindex="activeView === view.id ? 0 : -1"
            @click="showView(view.id)"
            @keydown="navigateViews($event, index)"
          >
            {{ view.label }}
          </button>
        </div>
        <button
          class="export-button"
          type="button"
          :disabled="!analysis"
          @click="exportDialog?.showModal()"
        >
          Export JSON
        </button>
      </div>

      <section
        v-show="activeView === 'code'"
        id="workspace-panel-code"
        class="editor"
        role="tabpanel"
        aria-labelledby="workspace-tab-code"
      >
        <FileTabs
          :files="openedFiles"
          :selected-path="selectedPath"
          @select="openFile"
          @close="closeFile"
        />

        <CodeViewer :file="selectedFile" class="workspace-viewer" />
      </section>

      <section
        v-show="activeView === 'graph'"
        id="workspace-panel-graph"
        role="tabpanel"
        aria-labelledby="workspace-tab-graph"
      >
        <DependencyGraph
          v-if="graphOpened"
          :analysis="analysis"
          :entry-path="project.entry"
          :selected-path="selectedPath"
          :error="analysisError"
          :active="activeView === 'graph'"
          @select="openFile"
        />
      </section>

      <section
        v-show="activeView === 'notes'"
        id="workspace-panel-notes"
        role="tabpanel"
        aria-labelledby="workspace-tab-notes"
      >
        <LearningNotes v-if="notesOpened" :is-example="isExample" :path="selectedPath" />
      </section>
    </div>

    <div
      class="workspace-divider"
      :class="{ 'is-active': drag?.pane === 'dependencies' }"
      role="separator"
      tabindex="0"
      aria-label="Resize dependencies"
      aria-controls="workspace-dependencies"
      aria-orientation="vertical"
      :aria-valuemin="MIN_PANE_WIDTH"
      :aria-valuemax="maxWidths.dependencies"
      :aria-valuenow="widths.dependencies"
      :aria-valuetext="`${widths.dependencies} pixels`"
      @pointerdown="startDrag($event, 'dependencies')"
      @keydown="resizeWithKeyboard($event, 'dependencies')"
    ></div>

    <DependencyInspector
      id="workspace-dependencies"
      :path="selectedPath"
      :analysis="analysis"
      :error="analysisError"
      class="workspace-inspector"
      @select="openFile"
    />
  </div>

  <dialog ref="exportDialog" class="export-dialog" aria-labelledby="analysis-export-title">
    <h2 id="analysis-export-title">Export dependency analysis</h2>
    <p>The JSON contains file paths, module references, and diagnostics.</p>
    <form method="dialog" class="export-actions">
      <button autofocus>Cancel</button>
      <button type="button" class="export-confirm" @click="exportAnalysis">Download JSON</button>
    </form>
  </dialog>
</template>

<style scoped>
.workspace {
  --workspace-divider-width: var(--space-3);
  --files-pane-default: 208px;
  --dependencies-pane-default: 216px;
  display: grid;
  grid-template-columns:
    var(--files-pane-width, var(--files-pane-default)) var(--workspace-divider-width)
    minmax(0, 1fr) var(--workspace-divider-width)
    var(--dependencies-pane-width, var(--dependencies-pane-default));
  padding: var(--space-5) 0;
  align-items: start;
}

.sidebar {
  min-width: 0;
  max-height: 70vh;
  overflow: auto;
}

.workspace-divider {
  position: relative;
  align-self: stretch;
  cursor: col-resize;
  touch-action: none;
}

.workspace-divider::after {
  position: absolute;
  inset: 0 calc(50% - 1px);
  background: transparent;
  content: '';
  transition: background var(--transition-fast);
}

.workspace-divider:hover::after,
.workspace-divider:focus-visible::after,
.workspace-divider.is-active::after {
  background: var(--color-primary);
}

.workspace.is-resizing,
.workspace.is-resizing :deep(*) {
  cursor: col-resize;
  user-select: none;
}

.workspace-main {
  display: grid;
  min-width: 0;
  gap: var(--space-2);
}

.workspace-toolbar,
.workspace-tabs {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1);
}

.workspace-toolbar {
  justify-content: space-between;
}

.workspace-toolbar button,
.export-actions button {
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  font-size: var(--text-xs);
}

.workspace-toolbar button:not(:disabled):hover,
.export-actions button:hover {
  background: var(--color-hover);
}

.workspace-tabs button[aria-selected='true'],
.export-actions .export-confirm {
  border-color: var(--color-primary);
  background: var(--color-selected-bg);
  color: var(--color-selected-text);
}

.export-button:disabled {
  cursor: default;
  opacity: 0.55;
}

.export-dialog {
  width: min(420px, calc(100% - 32px));
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text);
}

.export-dialog::backdrop {
  background: rgb(0 0 0 / 65%);
}

.export-dialog h2 {
  margin-bottom: var(--space-2);
  font-size: var(--text-md);
}

.export-actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.editor {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}

.editor > .workspace-viewer {
  border: 0;
  border-radius: 0;
}

@media (max-width: 900px) {
  .workspace {
    grid-template-columns: var(--files-pane-default) minmax(0, 1fr);
    gap: var(--space-3);
  }

  .workspace-divider {
    display: none;
  }

  .workspace-inspector {
    grid-column: 2;
  }
}

@media (max-width: 768px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }

  .sidebar {
    max-height: 34vh;
  }

  .workspace-inspector {
    grid-column: auto;
  }
}
</style>
