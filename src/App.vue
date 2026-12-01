<script setup lang="ts">
import { ref, computed } from 'vue'

import AppHeader from './components/AppHeader.vue'
import FileList from './components/FileList.vue'
import CodeViewer from './components/CodeViewer.vue'

import { loadFixtureProject } from './services/fixtureLoader'

const demoProject = loadFixtureProject()

const selectedPath = ref(
  demoProject.files.find((file) => file.path === demoProject.entry)?.path ??
    demoProject.files[0]?.path ??
    '',
)

const keyword = ref('')

const selectedFile = computed(() =>
  demoProject.files.find((file) => file.path === selectedPath.value),
)

const normalizedKeyword = computed(() => keyword.value.trim().toLowerCase())

const filteredFiles = computed(() =>
  demoProject.files.filter(({ path }) => path.toLowerCase().includes(normalizedKeyword.value)),
)

function selectFile(path: string) {
  selectedPath.value = path
}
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
          :searching="normalizedKeyword.length > 0"
          @select="selectFile"
        />
      </aside>

      <CodeViewer :file="selectedFile" />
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

@media (max-width: 768px) {
  .app {
    padding: 0 var(--space-4);
  }

  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
