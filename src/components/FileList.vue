<script setup lang="ts">
import { computed, reactive } from 'vue'

import type { SourceFile } from '../types/project'
import { buildFileTree } from '../services/fileTreeBuilder'
import FileTreeNode from './FileTreeNode.vue'

const props = defineProps<{
  files: SourceFile[]
  selectedPath: string | null
  searching: boolean
}>()

const emit = defineEmits<{
  select: [path: string]
}>()

const tree = computed(() => buildFileTree(props.files))
const collapsedPaths = reactive(new Set<string>())

function toggleDirectory(path: string) {
  if (!collapsedPaths.delete(path)) collapsedPaths.add(path)
}
</script>

<template>
  <section class="file-list">
    <div class="file-list-header">
      <h2>Files</h2>
      <span>{{ files.length }} files</span>
    </div>

    <ul v-if="tree.length > 0" class="tree-root">
      <FileTreeNode
        v-for="node in tree"
        :key="node.path"
        :node="node"
        :selected-path="selectedPath"
        :searching="searching"
        :collapsed-paths="collapsedPaths"
        @select="emit('select', $event)"
        @toggle="toggleDirectory"
      />
    </ul>

    <p v-else class="empty-state">No matching files.</p>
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
  margin-bottom: var(--space-1);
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

.tree-root {
  display: flex;
  flex-direction: column;

  margin: 0;
  padding: 0;
  list-style: none;
}

.empty-state {
  padding: var(--space-4) 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
