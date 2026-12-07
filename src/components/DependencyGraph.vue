<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { Handle, Position, VueFlow, type VueFlowStore } from '@vue-flow/core'
import '@vue-flow/core/dist/style.css'

import type { AnalysisResult } from '../types/project'
import { toGraph } from '../utils/graphAdapter'

const props = defineProps<{
  analysis?: AnalysisResult
  selectedPath: string | null
  error: string
}>()
const emit = defineEmits<{ select: [path: string] }>()

const MAX_GRAPH_FILES = 200
const tooLarge = computed(() => (props.analysis?.nodes.length ?? 0) > MAX_GRAPH_FILES)
const flow = shallowRef<VueFlowStore>()

// Vue Flow owns the node positions. Selection only changes the rendered classes.
const graph = computed(() => (props.analysis && !tooLarge.value ? toGraph(props.analysis) : null))
const relatedPaths = computed(() => {
  const paths = new Set<string>()
  for (const { source, target } of graph.value?.edges ?? []) {
    if (source === props.selectedPath) paths.add(target)
    if (target === props.selectedPath) paths.add(source)
  }
  return paths
})
</script>

<template>
  <section class="dependency-graph" aria-labelledby="dependency-graph-title">
    <header class="graph-header">
      <h2 id="dependency-graph-title">Dependency Graph</h2>
      <div v-if="graph?.nodes.length" class="graph-controls">
        <button type="button" aria-label="Zoom out" :disabled="!flow" @click="flow?.zoomOut()">
          −
        </button>
        <button type="button" aria-label="Zoom in" :disabled="!flow" @click="flow?.zoomIn()">
          +
        </button>
        <button type="button" :disabled="!flow" @click="flow?.fitView({ maxZoom: 1 })">
          Fit view
        </button>
      </div>
    </header>

    <p v-if="error" class="graph-message" role="alert">{{ error }}</p>
    <p v-else-if="!analysis" class="graph-message" role="status">Analyzing project…</p>
    <p v-else-if="tooLarge" class="graph-message">
      The graph supports up to {{ MAX_GRAPH_FILES }} files. Browse this project in the file
      explorer.
    </p>
    <p v-else-if="!graph?.nodes.length" class="graph-message">No files to display.</p>

    <div v-else class="graph-canvas">
      <VueFlow
        :nodes="graph.nodes"
        :edges="graph.edges"
        fit-view-on-init
        :min-zoom="0.05"
        :max-zoom="2"
        :nodes-connectable="false"
        :nodes-focusable="false"
        :edges-focusable="false"
        :edges-updatable="false"
        :elements-selectable="false"
        :delete-key-code="null"
        @init="flow = $event"
        @node-click="emit('select', $event.node.id)"
      >
        <template #node-default="{ id }">
          <Handle type="target" :position="Position.Top" />
          <button
            type="button"
            class="graph-node"
            :class="{ 'is-current': id === selectedPath, 'is-related': relatedPaths.has(id) }"
            :aria-current="id === selectedPath ? 'true' : undefined"
            :title="id"
            @click.stop="emit('select', id)"
            @keydown.enter.prevent.stop="emit('select', id)"
            @keydown.space.prevent
            @keyup.space.prevent.stop="emit('select', id)"
          >
            <span>{{ id }}</span>
          </button>
          <Handle type="source" :position="Position.Bottom" />
        </template>
      </VueFlow>
    </div>
  </section>
</template>

<style scoped>
.dependency-graph {
  min-width: 0;
  overflow: hidden;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}

.graph-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
}

.graph-header h2 {
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
}

.graph-controls {
  display: flex;
  gap: var(--space-1);
}

.graph-controls button {
  min-width: 32px;
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  font-size: var(--text-xs);
}

.graph-controls button:hover {
  background: var(--color-hover);
}

.graph-message {
  padding: var(--space-4);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

.graph-canvas {
  height: clamp(300px, 42vh, 460px);
  background: radial-gradient(circle, var(--color-border) 1px, transparent 1px) 0 0 / 16px 16px;
  color: var(--color-text-muted);
}

.graph-canvas :deep(.vue-flow__edge-path) {
  stroke: currentColor;
  stroke-width: 1.5;
}

.graph-canvas :deep(.vue-flow__handle) {
  opacity: 0;
  pointer-events: none;
}

.graph-node {
  display: grid;
  width: 248px;
  min-height: 48px;
  align-items: center;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-text-muted);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  text-align: left;
  cursor: inherit;
}

.graph-node span {
  display: -webkit-box;
  overflow: hidden;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
}

.graph-node:hover,
.graph-node.is-related {
  border-color: var(--color-primary);
}

.graph-node.is-current {
  border-color: var(--color-primary);
  background: var(--color-selected-bg);
  color: var(--color-selected-text);
  box-shadow: inset 3px 0 var(--color-primary);
}
</style>
