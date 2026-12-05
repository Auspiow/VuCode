<script setup lang="ts">
import { ref, computed } from 'vue'

import type { FileTreeNode as TreeNode } from '../types/project'

import { ChevronRight, ChevronDown, Folder, FolderOpen } from '@lucide/vue'
import FileIcon from './FileIcon.vue'

const props = defineProps<{
  node: TreeNode
  selectedPath: string | null
  searching: boolean
}>()

const emit = defineEmits<{
  select: [path: string]
}>()

const expanded = ref(false)

const isExpanded = computed(() => props.searching || expanded.value)

function toggleDirectory() {
  if (!props.searching) {
    expanded.value = !expanded.value
  }
}
</script>

<template>
  <li class="tree-node">
    <template v-if="node.kind === 'directory'">
      <button class="tree-item directory-item" :aria-expanded="isExpanded" @click="toggleDirectory">
        <component
          :is="isExpanded ? ChevronDown : ChevronRight"
          class="tree-chevron"
          aria-hidden="true"
        />

        <component
          :is="isExpanded ? FolderOpen : Folder"
          class="tree-icon folder-icon"
          aria-hidden="true"
        />

        <span class="node-name">
          {{ node.name }}
        </span>
      </button>

      <ul v-show="isExpanded" class="tree-children">
        <FileTreeNode
          v-for="child in node.children"
          :key="child.path"
          :node="child"
          :selected-path="selectedPath"
          :searching="searching"
          @select="emit('select', $event)"
        />
      </ul>
    </template>

    <button
      v-else
      class="tree-item file-item"
      :class="{ active: node.path === selectedPath }"
      :aria-current="node.path === selectedPath ? 'true' : undefined"
      @click="emit('select', node.path)"
    >
      <span class="tree-chevron-spacer" aria-hidden="true"></span>

      <FileIcon :path="node.path" />

      <span class="node-name">
        {{ node.name }}
      </span>
    </button>
  </li>
</template>

<style scoped>
.tree-node {
  min-width: 0;
}

.tree-item {
  display: flex;
  align-items: center;
  gap: var(--space-2);

  width: 100%;
  padding: var(--space-1) var(--space-2);

  border: 0;
  border-left: 2px solid transparent;
  border-radius: var(--radius-sm);

  background: transparent;
  color: var(--color-text);

  font-family: var(--font-code);
  font-size: var(--text-xs);
  text-align: left;

  transition:
    background var(--transition-fast),
    color var(--transition-fast);
}

.tree-item:hover {
  background: var(--color-hover);
}

.directory-item {
  font-weight: var(--weight-medium);
}

.tree-chevron,
.tree-chevron-spacer {
  width: var(--size-tree-chevron);
  height: var(--size-tree-chevron);
  flex-shrink: 0;
}

.tree-chevron {
  color: var(--color-text-muted);
  stroke-width: 1.8;
}

.tree-icon {
  width: var(--size-folder-icon);
  height: var(--size-folder-icon);
  flex-shrink: 0;
  stroke-width: 1.6;
}

.folder-icon {
  color: var(--color-icon-folder);
}

.node-name {
  min-width: 0;
  overflow-wrap: anywhere;
}

.file-item.active {
  background: var(--color-selected-bg);
  color: var(--color-selected-text);
  border-left-color: var(--color-primary);
}

.tree-children {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);

  margin: 0 0 0 var(--space-2);
  padding: 0 0 0 var(--space-2);

  list-style: none;
  border-left: 1px solid var(--color-border);
}
</style>
