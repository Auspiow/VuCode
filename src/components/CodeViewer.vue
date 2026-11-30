<script setup lang="ts">
import { computed } from 'vue'
import type { SourceFile } from '../types/project'

const props = defineProps<{
  file: SourceFile | undefined
}>()

const lines = computed(() => props.file?.content.split('\n') ?? [])
</script>

<template>
  <section class="code-viewer">
    <template v-if="file">
      <header class="viewer-header">
        <span>{{ file.path }}</span>
        <span class="line-count"> {{ lines.length }} lines </span>
      </header>

      <div class="code-body">
        <div v-for="(line, index) in lines" :key="index" class="code-line">
          <span class="line-number">
            {{ index + 1 }}
          </span>

          <code>{{ line }}</code>
        </div>
      </div>
    </template>

    <div v-else class="empty-state">No file selected</div>
  </section>
</template>

<style scoped>
.code-viewer {
  min-width: 0;
  min-height: 500px;
  background: #0d1117;
  border: 1px solid #30363d;
  border-radius: 8px;
  overflow: hidden;
}

.viewer-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  background: #161b22;
  border-bottom: 1px solid #30363d;
  font-family: monospace;
  font-size: 13px;
}

.line-count {
  color: #8b949e;
  flex-shrink: 0;
}

.code-body {
  padding: 16px 0;
  overflow-x: auto;
}

.code-line {
  display: flex;
  min-width: max-content;
  min-height: 24px;
  line-height: 24px;
  font-family: monospace;
  font-size: 13px;
}

.line-number {
  width: 48px;
  flex-shrink: 0;
  padding-right: 16px;
  text-align: right;
  color: #6e7681;
  user-select: none;
}

code {
  padding-right: 16px;
  white-space: pre;
  color: #e6edf3;
}

.empty-state {
  display: grid;
  min-height: 500px;
  place-items: center;
  color: #8b949e;
}
</style>
