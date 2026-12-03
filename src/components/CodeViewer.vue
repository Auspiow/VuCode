<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'

import type { SourceFile } from '../types/project'
import { highlightFile, getFileLanguage, type CodeToken } from '../services/syntaxHighlighter'

const props = defineProps<{
  file: SourceFile | undefined
}>()

const plainLines = computed<CodeToken[][]>(
  () => props.file?.content.split(/\r\n?|\n/).map((content) => [{ content }]) ?? [],
)

const highlightedLines = shallowRef<CodeToken[][] | null>(null)

const lines = computed(() => highlightedLines.value ?? plainLines.value)

const language = computed(() => (props.file ? getFileLanguage(props.file.path) : 'text'))

watch(
  () => props.file,
  async (file, _, onCleanup) => {
    highlightedLines.value = null

    if (!file) return

    let cancelled = false

    onCleanup(() => {
      cancelled = true
    })

    try {
      const tokens = await highlightFile(file)

      if (!cancelled) {
        highlightedLines.value = tokens
      }
    } catch (error) {
      console.warn('Syntax highlighting failed:', error)
    }
  },
  { immediate: true },
)
</script>

<template>
  <section class="code-viewer">
    <template v-if="file">
      <header class="viewer-header">
        <span class="file-path">{{ file.path }}</span>

        <div class="viewer-meta">
          <span>{{ language }}</span>
          <span>{{ lines.length }} lines</span>
        </div>
      </header>

      <div class="code-body">
        <div v-for="(line, index) in lines" :key="index" class="code-line">
          <span class="line-number" aria-hidden="true">
            {{ index + 1 }}
          </span>

          <code class="line-content"
            ><span
              v-for="(token, tokenIndex) in line"
              :key="tokenIndex"
              :style="{ color: token.color }"
              >{{ token.content }}</span
            ></code
          >
        </div>
      </div>
    </template>

    <div v-else class="empty-state">
      <div>
        <p class="empty-title">No file opened</p>
        <p>Select a file from the explorer to start reading.</p>
      </div>
    </div>
  </section>
</template>

<style scoped>
.code-viewer {
  min-width: 0;
  min-height: var(--viewer-min-height);

  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);

  overflow: hidden;
}

.viewer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-4);

  padding: var(--space-3) var(--space-4);

  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);

  font-family: var(--font-code);
  font-size: var(--text-xs);
}

.file-path {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.viewer-meta {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex-shrink: 0;

  color: var(--color-text-muted);
}

.code-body {
  padding: var(--space-4) 0;
  overflow: auto;
  max-height: 70vh;
}

.code-line {
  display: flex;
  min-width: max-content;
  min-height: var(--leading-code);

  font-family: var(--font-code);
  font-size: var(--text-sm);
  line-height: var(--leading-code);
}

.line-number {
  width: 52px;
  flex-shrink: 0;
  padding-right: var(--space-4);

  text-align: right;
  color: var(--color-text-muted);

  font-variant-numeric: tabular-nums;
  user-select: none;
}

.line-content {
  padding-right: var(--space-5);

  color: var(--color-text);
  white-space: pre;
  tab-size: 2;

  font-family: var(--font-code);
}

.empty-state {
  display: grid;
  min-height: var(--viewer-min-height);
  place-items: center;
  padding: var(--space-5);
  text-align: center;

  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.empty-title {
  margin-bottom: var(--space-2);
  color: var(--color-text);
  font-size: var(--text-md);
  font-weight: var(--weight-medium);
}

@media (max-width: 600px) {
  .viewer-meta {
    gap: var(--space-2);
  }

  .viewer-meta span:first-child {
    display: none;
  }
}
</style>
