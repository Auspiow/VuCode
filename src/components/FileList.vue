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
          :aria-current="file.path === selectedPath ? 'true' : undefined"
        >
          {{ file.path }}
        </button>
      </li>
    </ul>

    <p v-if="files.length === 0" class="empty-state">No matching files.</p>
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
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.file-list-header h2 {
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);

  text-transform: uppercase;
  letter-spacing: var(--tracking-wide);
}

.file-list-header span {
  flex-shrink: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

ul {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);

  margin: 0;
  padding: 0;
  list-style: none;
}

.file-item {
  display: block;
  width: 100%;

  padding: var(--space-2) var(--space-3);

  background: transparent;
  color: var(--color-text);

  border: 0;
  border-left: 2px solid transparent;
  border-radius: var(--radius-sm);

  font-family: var(--font-code);
  font-size: var(--text-xs);
  text-align: left;
  overflow-wrap: anywhere;

  transition:
    background var(--transition-fast),
    color var(--transition-fast);
}

.file-item:hover {
  background: var(--color-hover);
}

.file-item.active {
  background: var(--color-selected-bg);
  color: var(--color-selected-text);
  border-left-color: var(--color-primary);
}

.empty-state {
  padding: var(--space-4) 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
