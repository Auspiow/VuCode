<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

import AppHeader from './components/AppHeader.vue'
import ProjectImport from './components/ProjectImport.vue'
import ProjectWorkspace from './components/ProjectWorkspace.vue'
import { useFileSearch } from './composables/useFileSearch'
import { useProjectImport } from './composables/useProjectImport'
import type { PaneWidths } from './composables/useWorkspaceResize'

const {
  project,
  workspaceKey,
  status,
  error,
  importFolder,
  importZip,
  importExample,
  clearProject,
  cancel,
} = useProjectImport()

const { keyword, searching, filteredFiles } = useFileSearch(project)
const paneWidths = ref<Partial<PaneWidths>>({})
const resettingFileQuery = ref(false)
const route = useRoute()
const router = useRouter()

watch(project, async (nextProject) => {
  keyword.value = ''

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
    <AppHeader title="VuCode" description="Explore and understand your codebase.">
      <section class="project-details" aria-label="Current project">
        <h2>{{ project?.name ?? 'No project loaded' }}</h2>
        <p v-if="project">Entry: {{ project.entry ?? 'Unknown' }}</p>
      </section>
    </AppHeader>

    <section class="project-toolbar" aria-label="Project tools">
      <input
        v-if="project"
        v-model="keyword"
        type="search"
        class="search-input"
        placeholder="Search files..."
        aria-label="Search files"
      />

      <ProjectImport
        class="toolbar-import"
        :status="status"
        :error="error"
        :has-project="project !== null"
        @folder="importFolder"
        @zip="importZip"
        @example="importExample"
        @clear="clearProject"
        @cancel="cancel"
      />
    </section>

    <ProjectWorkspace
      v-if="project && !resettingFileQuery"
      :key="workspaceKey"
      v-model:pane-widths="paneWidths"
      :project="project"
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
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3) var(--space-5);
  padding: var(--space-5) 0;
  border-bottom: 1px solid var(--color-border);
}

.project-details {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-1) var(--space-4);
  min-width: 0;
  overflow-wrap: anywhere;
}

.project-details h2 {
  font-family: var(--font-heading);
  font-size: var(--text-xl);
  font-weight: var(--weight-regular);
  line-height: var(--leading-tight);
}

.project-details p {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.search-input {
  width: min(100%, var(--sidebar-width));
  padding: var(--space-3);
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

.toolbar-import {
  margin-inline-start: auto;
}

@media (max-width: 768px) {
  .app {
    padding: 0 var(--space-4);
  }

  .toolbar-import {
    margin-inline-start: 0;
  }
}
</style>
