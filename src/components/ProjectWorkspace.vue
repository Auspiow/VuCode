<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from 'vue'

import CodeViewer from './CodeViewer.vue'
import DependencyGraph from './DependencyGraph.vue'
import DependencyInspector from './DependencyInspector.vue'
import FileList from './FileList.vue'
import FileTabs from './FileTabs.vue'

import { useWorkspace } from '../composables/useWorkspace'
import {
  MIN_PANE_WIDTH,
  useWorkspaceResize,
  type PaneWidths,
} from '../composables/useWorkspaceResize'
import type { AnalysisResult, SourceFile, SourceProject } from '../types/project'

const props = defineProps<{
  project: SourceProject
  filteredFiles: SourceFile[]
  searching: boolean
}>()

const paneWidths = defineModel<Partial<PaneWidths>>('paneWidths', { required: true })
const workspace = useTemplateRef<HTMLElement>('workspace')
const { drag, widths, maxWidths, paneStyles, startDrag, resizeWithKeyboard } = useWorkspaceResize(
  workspace,
  paneWidths,
)

const { openedFiles, selectedPath, selectedFile, openFile, closeFile } = useWorkspace(props.project)

const analysis = shallowRef<AnalysisResult>()
const analysisError = ref('')
let worker: Worker | undefined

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
        @select="openFile"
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
      <DependencyGraph
        :analysis="analysis"
        :selected-path="selectedPath"
        :error="analysisError"
        @select="openFile"
      />

      <section class="editor" aria-label="Code workspace">
        <FileTabs
          :files="openedFiles"
          :selected-path="selectedPath"
          @select="openFile"
          @close="closeFile"
        />

        <CodeViewer :file="selectedFile" class="workspace-viewer" />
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
</template>

<style scoped>
.workspace {
  --workspace-divider-width: var(--space-5);
  display: grid;
  grid-template-columns:
    var(--files-pane-width, var(--sidebar-width)) var(--workspace-divider-width)
    minmax(0, 1fr) var(--workspace-divider-width)
    var(--dependencies-pane-width, var(--sidebar-width));
  padding: var(--space-5) 0;
  align-items: start;
}

.sidebar {
  min-width: 0;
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
  gap: var(--space-4);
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

@media (max-width: 1100px) {
  .workspace {
    grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
    gap: var(--space-5);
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

  .workspace-inspector {
    grid-column: auto;
  }
}
</style>
