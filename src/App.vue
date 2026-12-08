<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppHeader from './components/AppHeader.vue'
import FileTypeFilter from './components/FileTypeFilter.vue'
import ProjectImport from './components/ProjectImport.vue'
import ProjectWorkspace from './components/ProjectWorkspace.vue'
import { useFileSearch } from './composables/useFileSearch'
import { useProjectImport } from './composables/useProjectImport'
import type { PaneWidths } from './composables/useWorkspaceResize'

const {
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
} = useProjectImport()

const { keyword, selectedExtensions, fileTypes, searching, filteredFiles, reset } =
  useFileSearch(project)
const paneWidths = ref<Partial<PaneWidths>>({})
const resettingFileQuery = ref(false)
const route = useRoute()
const router = useRouter()

watch(project, async (nextProject) => {
  reset()

  // Keep initial deep links but reset the file query when the project changes later.
  if ((!nextProject || workspaceKey.value > 1) && 'file' in route.query) {
    const query = { ...route.query }
    delete query.file
    resettingFileQuery.value = true
    try {
      await router.replace({ query, hash: route.hash })
    } finally {
      resettingFileQuery.value = false
    }
  }
})

onMounted(importExample)
</script>

<template>
  <main class="app">
    <AppHeader title="VuCode" description="Explore and understand your codebase." />

    <section class="project-toolbar" aria-label="Project tools">
      <ProjectImport
        :busy="Boolean(status)"
        :has-project="project !== null"
        @folder="importFolder"
        @zip="importZip"
        @example="importExample"
        @clear="clearProject"
        @cancel="cancel"
      />

      <h2 class="project-name" :title="project?.name">
        {{ project?.name ?? 'No project loaded' }}
      </h2>

      <div v-if="project" class="file-search">
        <input
          v-model="keyword"
          type="search"
          class="search-input"
          placeholder="Search files..."
          aria-label="Search files"
        />
        <FileTypeFilter v-model="selectedExtensions" :types="fileTypes" />
      </div>

      <p v-if="status" class="import-message" role="status">{{ status }}</p>
      <p v-if="error" class="import-message" role="alert">Import failed. {{ error }}</p>
    </section>

    <ProjectWorkspace
      v-if="project && !resettingFileQuery"
      :key="workspaceKey"
      v-model:pane-widths="paneWidths"
      :project="project"
      :is-example="isExample"
      :filtered-files="filteredFiles"
      :searching="searching"
    />
  </main>
</template>

<style scoped>
.app {
  max-width: var(--layout-max-width);
  margin: 0 auto;
  padding: 0 var(--space-6);
}

.project-toolbar {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) min(49%, 352px);
  align-items: center;
  gap: var(--space-2) var(--space-3);
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--color-border);
}

.project-name {
  overflow: hidden;
  font-family: var(--font-heading);
  font-size: 20px;
  font-weight: var(--weight-regular);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.import-message {
  grid-column: 1 / -1;
  font-size: var(--text-xs);
  color: var(--color-text-muted);
  overflow-wrap: anywhere;
}

.file-search {
  display: flex;
  gap: var(--space-2);
}

.search-input {
  flex: 1;
  min-width: 0;
  min-height: 34px;
  padding: var(--space-1) var(--space-2);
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

@media (max-width: 768px) {
  .app {
    padding: 0 var(--space-4);
  }
}

@media (max-width: 620px) {
  .project-toolbar {
    grid-template-columns: auto minmax(0, 1fr);
  }

  .file-search {
    grid-column: 1 / -1;
  }
}
</style>
