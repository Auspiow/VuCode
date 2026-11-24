<script setup lang="ts">
import type { SourceFile } from '../types/project'

defineProps<{
  files: SourceFile[]
}>()
</script>

<template>
  <section class="file-list">
    <div class="file-list-header">
      <h2>Project Files</h2>
      <span>{{ files.length }} files</span>
    </div>

    <ul>
      <li
        v-for="file in files"
        :key="file.path"
        class="file-item"
      >
        {{ file.path }}
      </li>
    </ul>
  </section>
</template>

<style scoped>
.file-list {
  padding: 20px 0;
}

.file-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.file-list-header span {
  color: #8b949e;
  font-size: 14px;
}

ul {
  padding: 0;
  list-style: none;
}

.file-item {
  padding: 12px;
  margin-bottom: 6px;
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 6px;
  font-family: monospace;
}

.file-item:hover {
  background: #21262d;
}
</style>