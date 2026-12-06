<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef } from 'vue'

import CodeViewer from './CodeViewer.vue'
import DependencyInspector from './DependencyInspector.vue'
import FileList from './FileList.vue'
import FileTabs from './FileTabs.vue'

import { useFileSearch } from '../composables/useFileSearch'
import { useWorkspace } from '../composables/useWorkspace'
import type { AnalysisResult, SourceProject } from '../types/project'

const props = defineProps<{ project: SourceProject }>()

const { openedFiles, selectedPath, selectedFile, openFile, selectFile, closeFile } = useWorkspace(
  props.project,
)

const { keyword, searching, filteredFiles } = useFileSearch(props.project)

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
  <div class="workspace">
    <aside class="sidebar">
      <input
        v-model="keyword"
        class="search-input"
        placeholder="Search files..."
        aria-label="Search files"
      />

      <FileList
        :files="filteredFiles"
        :selected-path="selectedPath"
        :searching="searching"
        @select="openFile"
      />
    </aside>

    <section class="editor" aria-label="Code workspace">
      <FileTabs
        :files="openedFiles"
        :selected-path="selectedPath"
        @select="selectFile"
        @close="closeFile"
      />

      <CodeViewer :file="selectedFile" class="workspace-viewer" />
    </section>

    <DependencyInspector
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
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr) var(--sidebar-width);
  gap: var(--space-5);
  padding: var(--space-5) 0;
  align-items: start;
}

.sidebar {
  min-width: 0;
}

.search-input {
  width: 100%;
  padding: var(--space-3);
  margin-bottom: var(--space-5);
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: var(--text-xs);
  transition: border-color var(--transition-fast);
}

.search-input:focus {
  border-color: var(--color-primary);
}

.search-input::placeholder {
  color: var(--color-text-muted);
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
