<script setup lang="ts">
import AppHeader from './components/AppHeader.vue'
import FileList from './components/FileList.vue'
import { demoProject } from './data/demo'
</script>

<template>
  <main class="app">
    <AppHeader
      title="VuCode"
      description="Explore and understand your codebase."
    />

    <section class="project-info">
      <h2>{{ demoProject.name }}</h2>
      <p>Entry: {{ demoProject.entry }}</p>
    </section>

    <FileList :files="demoProject.files" />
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
  max-width: 1000px;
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
</style>