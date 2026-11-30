<script setup lang="ts">
import { ref, computed } from 'vue'

import AppHeader from './components/AppHeader.vue'
import FileList from './components/FileList.vue'
import CodeViewer from './components/CodeViewer.vue'

import { loadFixtureProject } from './services/fixtureLoader'

const demoProject = loadFixtureProject()

// 原始状态
const selectedPath = ref(
  demoProject.files.find((file) => file.path === demoProject.entry)?.path ??
    demoProject.files[0]?.path ??
    '',
)

const keyword = ref('')

// 派生状态
const selectedFile = computed(() =>
  demoProject.files.find((file) => file.path === selectedPath.value),
)

const filteredFiles = computed(() =>
  demoProject.files.filter(({ path }) => path.toLowerCase().includes(keyword.value.toLowerCase())),
)

// 用户交互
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

        <FileList :files="filteredFiles" :selected-path="selectedPath" @select="selectFile" />
      </aside>

      <CodeViewer :file="selectedFile" />
    </div>
  </main>
</template>

<style>
:root {
  font-family: Inter, system-ui, sans-serif;
  color: #e6edf3;
  background: #0d1117;
}

body {
  margin: 0;
}

* {
  box-sizing: border-box;
}

.app {
  max-width: 1440px;
  margin: 0 auto;
  padding: 0 24px;
}

.project-info {
  padding: 15px 0;
  border-bottom: 1px solid #30363d;
}

.project-info p {
  color: #8b949e;
}

.workspace {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
  gap: 20px;
  padding: 24px 0;
  align-items: start;
}

.sidebar {
  min-width: 0;
}

.search-input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #30363d;
  border-radius: 6px;
  background: #161b22;
  color: #e6edf3;
  outline: none;
}

.search-input:focus {
  border-color: #42b883;
}

.search-input::placeholder {
  color: #6e7681;
}

@media (max-width: 768px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
