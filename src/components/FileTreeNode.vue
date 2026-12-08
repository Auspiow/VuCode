<script setup lang="ts">
import { computed } from 'vue'

import type { FileTreeNode as TreeNode } from '../types/project'

import { ChevronRight, ChevronDown, Folder, FolderOpen } from '@lucide/vue'
import FileIcon from './FileIcon.vue'

const props = defineProps<{
  node: TreeNode
  selectedPath: string | null
  searching: boolean
  collapsedPaths: ReadonlySet<string>
}>()

const emit = defineEmits<{
  select: [path: string]
  toggle: [path: string]
}>()

const isExpanded = computed(() => props.searching || !props.collapsedPaths.has(props.node.path))

function toggleDirectory() {
  if (!props.searching) {
    emit('toggle', props.node.path)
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
          :collapsed-paths="collapsedPaths"
          @select="emit('select', $event)"
          @toggle="emit('toggle', $event)"
        />
      </ul>
    </template>

    <button
      v-else
      class="tree-item file-item"
      :class="{ active: node.path === selectedPath }"
      :aria-current="node.path === selectedPath ? 'true' : undefined"
      :title="node.path"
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
  gap: var(--space-1);

  width: 100%;
  min-height: 24px;
  padding: 2px var(--space-1);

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
  width: 15px;
  height: 15px;
  flex-shrink: 0;
  stroke-width: 1.6;
}

.folder-icon {
  color: var(--color-icon-folder);
}

.node-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.file-item :deep(.file-type-icon) {
  width: 15px;
  height: 15px;
}

.file-item.active {
  background: var(--color-selected-bg);
  color: var(--color-selected-text);
  border-left-color: var(--color-primary);
}

.tree-children {
  display: flex;
  flex-direction: column;
  margin: 0 0 0 var(--space-1);
  padding: 0 0 0 var(--space-2);

  list-style: none;
  border-left: 1px solid var(--color-border);
}
</style>
