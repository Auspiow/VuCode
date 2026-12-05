<script setup lang="ts">
import { ref, shallowRef } from 'vue'

import AppHeader from './components/AppHeader.vue'
import ProjectWorkspace from './components/ProjectWorkspace.vue'
import { loadFixtureProject } from './services/fixtureLoader'
import type { SourceProject } from './types/project'

const exampleProject = loadFixtureProject()
const project = shallowRef(exampleProject)
const workspaceKey = ref(0)
const zipInput = ref<HTMLInputElement | null>(null)
const importing = ref(false)
const importError = ref('')

function openProject(nextProject: SourceProject) {
  project.value = nextProject
  workspaceKey.value++
}

function loadExample() {
  importError.value = ''
  openProject(exampleProject)
}

async function importZip(event: Event) {
  const input = event.currentTarget
  if (!(input instanceof HTMLInputElement) || importing.value) return

  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  importing.value = true
  importError.value = ''

  try {
    const { loadZipProject } = await import('./services/zipProjectLoader')
    const nextProject = await loadZipProject(file)
    openProject(nextProject)
  } catch (error) {
    importError.value = error instanceof Error ? error.message : 'Could not read the ZIP file.'
  } finally {
    importing.value = false
  }
}
</script>

<template>
  <main class="app">
    <AppHeader title="VuCode" description="Explore and understand your codebase." />

    <section class="project-info" aria-label="Current project">
      <div class="project-details">
        <h2>{{ project.name }}</h2>
        <p>Entry: {{ project.entry }}</p>
      </div>

      <div class="project-actions">
        <input
          ref="zipInput"
          type="file"
          accept=".zip,application/zip"
          :disabled="importing"
          hidden
          @change="importZip"
        />

        <button type="button" :disabled="importing" @click="zipInput?.click()">Import ZIP</button>

        <button
          v-if="project !== exampleProject"
          type="button"
          :disabled="importing"
          @click="loadExample"
        >
          Load example
        </button>
      </div>

      <p v-if="importing" class="project-message" role="status">Reading ZIP…</p>
      <p v-if="importError" class="project-message" role="alert">
        Import failed. {{ importError }}
      </p>
    </section>

    <ProjectWorkspace :key="workspaceKey" :project="project" />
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
}

.project-info p {
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.project-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.project-actions button {
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--text-xs);
}

.project-actions button:hover:enabled {
  background: var(--color-hover);
}

.project-actions button:disabled {
  cursor: wait;
  opacity: 0.6;
}

.project-message {
  flex-basis: 100%;
  overflow-wrap: anywhere;
}

@media (max-width: 768px) {
  .app {
    padding: 0 var(--space-4);
  }
}
</style>
