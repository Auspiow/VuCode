<script setup lang="ts">
import AppHeader from './components/AppHeader.vue'
import FileList from './components/FileList.vue'
import FileTabs from './components/FileTabs.vue'
import CodeViewer from './components/CodeViewer.vue'

import { loadFixtureProject } from './services/fixtureLoader'
import { useWorkspace } from './composables/useWorkspace'
import { useFileSearch } from './composables/useFileSearch'

const demoProject = loadFixtureProject()

const { openedFiles, selectedPath, selectedFile, openFile, selectFile, closeFile } =
  useWorkspace(demoProject)

const { keyword, searching, filteredFiles } = useFileSearch(demoProject)
</script>

<template>
  <main class="app">
    <AppHeader title="VuCode" description="Explore and understand your codebase." />

    <section class="project-info">
      <h2>{{ demoProject.name }}</h2>
      <p>Entry: {{ demoProject.entry }}</p>
    </section>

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
    </div>
  </main>
</template>

<style scoped>
.app {
  max-width: var(--layout-max-width);
  margin: 0 auto;
  padding: 0 var(--space-6);
}

.project-info {
  padding: var(--space-5) 0;
  border-bottom: 1px solid var(--color-border);
}

.project-info h2 {
  font-family: var(--font-heading);
  font-size: var(--text-xl);
  font-weight: var(--weight-regular);
  line-height: var(--leading-tight);
}

.project-info p {
  margin-top: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.workspace {
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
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

@media (max-width: 768px) {
  .app {
    padding: 0 var(--space-4);
  }

  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
