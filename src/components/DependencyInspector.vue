<script setup lang="ts">
import { computed } from 'vue'

import type { AnalysisResult, DependencyEdge } from '../types/project'
import FileIcon from './FileIcon.vue'

const props = defineProps<{
  path: string | null
  analysis?: AnalysisResult
  error: string
}>()

const emit = defineEmits<{ select: [path: string] }>()

interface DependencyRow {
  edge: DependencyEdge
  label: string
}

const sections = computed(() => {
  const outgoing = {
    internal: [] as DependencyRow[],
    external: [] as DependencyRow[],
    unresolved: [] as DependencyRow[],
  }
  const incoming: DependencyRow[] = []

  for (const edge of props.analysis?.edges ?? []) {
    if (edge.source === props.path) {
      outgoing[edge.resolution].push({ edge, label: edge.target })
    }
    if (edge.resolution === 'internal' && edge.target === props.path) {
      incoming.push({ edge, label: edge.source })
    }
  }

  return [
    { title: 'Project imports', rows: outgoing.internal },
    { title: 'Imported by', rows: incoming },
    { title: 'External modules', rows: outgoing.external, hideIfEmpty: true },
    { title: 'Unresolved', rows: outgoing.unresolved, hideIfEmpty: true },
  ].filter(({ rows, hideIfEmpty }) => !hideIfEmpty || rows.length > 0)
})

const diagnostics = computed(
  () => props.analysis?.diagnostics.filter(({ path }) => path === props.path) ?? [],
)
</script>

<template>
  <aside class="dependency-inspector" aria-label="Dependencies">
    <h2>Dependencies</h2>

    <div class="inspector-body">
      <p v-if="error" class="inspector-message" role="alert">{{ error }}</p>
      <p v-else-if="!analysis" class="inspector-message" role="status">Analyzing project…</p>
      <p v-else-if="path === null" class="inspector-message">
        Open a file to see its dependencies.
      </p>

      <template v-else>
        <section v-for="section in sections" :key="section.title" class="dependency-section">
          <h3>{{ section.title }}</h3>
          <ul v-if="section.rows.length" class="dependency-list">
            <li v-for="row in section.rows" :key="row.edge.id">
              <button
                v-if="row.edge.resolution === 'internal'"
                type="button"
                class="dependency-row dependency-link"
                :title="row.label"
                @click="emit('select', row.label)"
              >
                <FileIcon :path="row.label" />
                <span class="dependency-name">{{ row.label }}</span>
                <span v-if="row.edge.typeOnly" class="dependency-kind">Type</span>
                <span v-else-if="row.edge.kind === 're-export'" class="dependency-kind">
                  Re-export
                </span>
              </button>

              <div v-else class="dependency-row">
                <span class="dependency-name">{{ row.label }}</span>
                <span v-if="row.edge.typeOnly" class="dependency-kind">Type</span>
                <span v-else-if="row.edge.kind === 're-export'" class="dependency-kind">
                  Re-export
                </span>
              </div>
            </li>
          </ul>
          <p v-else class="inspector-message">None</p>
        </section>

        <section v-if="diagnostics.length" class="dependency-section">
          <h3>Analysis notes</h3>
          <ul class="dependency-list">
            <li v-for="(diagnostic, index) in diagnostics" :key="index" class="inspector-message">
              {{ diagnostic.message }}
            </li>
          </ul>
        </section>
      </template>
    </div>
  </aside>
</template>

<style scoped>
.dependency-inspector {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}

.dependency-inspector h2 {
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
}

.inspector-body {
  display: grid;
  gap: var(--space-3);
  max-height: 70vh;
  padding: var(--space-3);
  overflow: auto;
}

.dependency-section h3 {
  margin-bottom: var(--space-1);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
}

.dependency-list {
  display: grid;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.dependency-row {
  display: flex;
  align-items: baseline;
  gap: var(--space-2);
  width: 100%;
  padding: var(--space-1) var(--space-2);
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  font-size: var(--text-xs);
  text-align: left;
}

.dependency-link {
  align-items: center;
}

.dependency-link:hover {
  background: var(--color-hover);
  color: var(--color-selected-text);
}

.dependency-link:focus-visible {
  outline-offset: -2px;
}

.dependency-name,
.inspector-message {
  min-width: 0;
  overflow-wrap: anywhere;
}

.dependency-link .dependency-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dependency-kind,
.inspector-message {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

.dependency-kind {
  margin-inline-start: auto;
  flex-shrink: 0;
}
</style>
