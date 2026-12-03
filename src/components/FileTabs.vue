<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { X } from '@lucide/vue'

import type { SourceFile } from '../types/project'
import FileIcon from './FileIcon.vue'

const props = defineProps<{
  files: SourceFile[]
  selectedPath: string | null
}>()

const emit = defineEmits<{
  select: [path: string]
  close: [path: string]
}>()

const strip = ref<HTMLElement | null>(null)

function getFileName(path: string) {
  return path.split('/').pop() ?? path
}

const tabs = computed(() => {
  const counts = new Map<string, number>()

  for (const file of props.files) {
    const name = getFileName(file.path)
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }

  return props.files.map((file) => {
    const name = getFileName(file.path)
    const directory = file.path.split('/').slice(0, -1).join('/') || '.'

    return {
      path: file.path,
      name,
      directory: (counts.get(name) ?? 0) > 1 ? directory : '',
    }
  })
})

// Reveal a newly selected tab without scrolling the whole page.
watch(
  () => [props.selectedPath, tabs.value] as const,
  () => {
    const container = strip.value
    const activeTab = container?.querySelector<HTMLElement>('.file-tab.active')

    if (!container || !activeTab) return

    const viewport = container.getBoundingClientRect()
    const tab = activeTab.getBoundingClientRect()

    if (tab.left < viewport.left) {
      container.scrollLeft += tab.left - viewport.left
    } else if (tab.right > viewport.right) {
      container.scrollLeft += tab.right - viewport.right
    }
  },
  { flush: 'post' },
)
</script>

<template>
  <nav v-if="tabs.length" ref="strip" class="file-tabs" aria-label="Open files">
    <div
      v-for="tab in tabs"
      :key="tab.path"
      class="file-tab"
      :class="{ active: tab.path === selectedPath }"
    >
      <button
        type="button"
        class="tab-select"
        :title="tab.path"
        :aria-label="`Open ${tab.path}`"
        :aria-current="tab.path === selectedPath ? 'true' : undefined"
        @click="emit('select', tab.path)"
      >
        <FileIcon :path="tab.path" />

        <span class="tab-name">
          {{ tab.name }}
        </span>

        <span v-if="tab.directory" class="tab-directory">
          {{ tab.directory }}
        </span>
      </button>

      <button
        type="button"
        class="tab-close"
        :title="`Close ${tab.path}`"
        :aria-label="`Close ${tab.path}`"
        @click="emit('close', tab.path)"
      >
        <X class="close-icon" aria-hidden="true" />
      </button>
    </div>
  </nav>
</template>

<style scoped>
.file-tabs {
  display: flex;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;

  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.file-tab {
  display: flex;
  align-items: center;
  flex: 0 0 auto;
  max-width: 100%;

  padding-right: var(--space-2);
  border-top: 2px solid transparent;
  border-right: 1px solid var(--color-border);

  color: var(--color-text-muted);
  transition:
    background var(--transition-fast),
    color var(--transition-fast);
}

.file-tab:hover {
  background: var(--color-hover);
  color: var(--color-text);
}

.file-tab.active {
  background: var(--color-bg);
  color: var(--color-selected-text);
  border-top-color: var(--color-primary);
}

.tab-select,
.tab-close {
  display: flex;
  align-items: center;
  border: 0;
  background: transparent;
  color: inherit;
}

.tab-select {
  min-width: 0;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-2) var(--space-3) var(--space-3);

  font-family: var(--font-code);
  font-size: var(--text-xs);
  text-align: left;
}

.tab-name,
.tab-directory {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tab-directory {
  color: var(--color-text-muted);
}

.tab-close {
  flex-shrink: 0;
  justify-content: center;
  padding: var(--space-1);
  border-radius: var(--radius-sm);
}

.tab-close:hover {
  background: var(--color-selected-bg);
  color: var(--color-text);
}

.tab-select:focus-visible,
.tab-close:focus-visible {
  outline-offset: -2px;
}

.close-icon {
  width: var(--size-tab-close);
  height: var(--size-tab-close);
  stroke-width: 1.8;
}
</style>
