<script setup lang="ts">
import type { SourceFile } from '../types/project'

defineProps<{
  files: SourceFile[]
  selectedPath: string
}>()

const emit = defineEmits<{
  select: [path: string]
}>()
</script>

<template>
  <section class="file-list">
    <div class="file-list-header">
      <h2>Project Files</h2>
      <span>{{ files.length }} files</span>
    </div>

    <ul>
      <li v-for="file in files" :key="file.path">
        <button
          class="file-item"
          :class="{ active: file.path === selectedPath }"
          @click="emit('select', file.path)"
        >
          {{ file.path }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.file-list {
  min-width: 0;
}

.file-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.file-list-header h2 {
  font-size: 16px;
}

.file-list-header span {
  color: #8b949e;
  font-size: 12px;
}

ul {
  padding: 0;
  list-style: none;
}

.file-item {
  display: block;
  width: 100%;
  padding: 12px;
  margin-bottom: 6px;
  background: #161b22;
  border: 1px solid #30363d;
  border-radius: 6px;
  color: #e6edf3;
  font-family: monospace;
  text-align: left;
  overflow-wrap: anywhere;
  cursor: pointer;
  transition: background 0.15s;
}

.file-item:hover {
  background: #21262d;
}

.file-item.active {
  background: #42b88318;
  border-color: #42b883;
  color: #42b883;
}
</style>
