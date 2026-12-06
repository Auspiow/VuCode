<script setup lang="ts">
import { onMounted } from 'vue'

import AppHeader from './components/AppHeader.vue'
import ProjectImport from './components/ProjectImport.vue'
import ProjectWorkspace from './components/ProjectWorkspace.vue'
import { useProjectImport } from './composables/useProjectImport'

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

onMounted(importExample)
</script>

<template>
  <main class="app">
    <AppHeader title="VuCode" description="Explore and understand your codebase." />

    <section class="project-info" aria-label="Current project">
      <div class="project-details">
        <h2>{{ project?.name ?? 'No project loaded' }}</h2>
        <p v-if="project">Entry: {{ project.entry ?? 'Unknown' }}</p>
      </div>

      <ProjectImport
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

    <ProjectWorkspace v-if="project" :key="workspaceKey" :project="project" />
  </main>
</template>

<style scoped>
.app {
  max-width: var(--layout-max-width);
  margin: 0 auto;
  padding: 0 var(--space-6);
}

.project-info {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3) var(--space-5);
  padding: var(--space-5) 0;
  border-bottom: 1px solid var(--color-border);
}

.project-details {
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
  margin-top: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

@media (max-width: 768px) {
  .app {
    padding: 0 var(--space-4);
  }
}
</style>
