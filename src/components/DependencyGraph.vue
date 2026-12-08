<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { BaseEdge, Handle, Position, VueFlow, type VueFlowStore } from '@vue-flow/core'
import { ChevronDown } from '@lucide/vue'
import '@vue-flow/core/dist/style.css'

import type { AnalysisResult } from '../types/project'
import {
  createDependencyGraph,
  folderOf,
  MAX_GRAPH_FILES,
  toGraph,
  type GraphScope,
} from '../utils/graphAdapter'
import FileIcon from './FileIcon.vue'

const props = defineProps<{
  analysis?: AnalysisResult
  entryPath: string | null
  selectedPath: string | null
  error: string
  active: boolean
}>()
const emit = defineEmits<{ select: [path: string] }>()

const scope = ref<GraphScope>('project')
const activePath = ref<string | null>(null)
const flow = shallowRef<VueFlowStore>()
const canvasOpened = ref(false)
const dependencies = computed(() =>
  props.analysis ? createDependencyGraph(props.analysis, props.entryPath) : null,
)
const positions = [Position.Top, Position.Right, Position.Bottom, Position.Left]

watch(
  [() => props.active, () => props.selectedPath],
  ([active, path]) => {
    if (!active) return
    activePath.value = path
    if ((scope.value === 'file' || scope.value === 'folder') && path === null)
      scope.value = 'project'
  },
  { immediate: true },
)

const scopeContext = computed(() => {
  if (scope.value === 'folder' && activePath.value) return folderOf(activePath.value)
  return scope.value === 'file' ? activePath.value : null
})
const graph = computed(() =>
  dependencies.value ? toGraph(dependencies.value, scope.value, scopeContext.value) : null,
)
const graphKey = computed(() => JSON.stringify([scope.value, scopeContext.value]))
const tooLarge = computed(() => (graph.value?.fileCount ?? 0) > MAX_GRAPH_FILES)
const hasCycles = computed(() =>
  graph.value?.edges.some((edge) => String(edge.class).includes('cycle-edge')),
)
const hasTypeImports = computed(() =>
  graph.value?.edges.some((edge) => String(edge.class).includes('type-edge')),
)
watch(graph, () => {
  flow.value = undefined
})
watch(
  () => props.active && Boolean(graph.value?.nodes.length),
  (ready) => {
    if (ready) canvasOpened.value = true
  },
  { immediate: true },
)

function loopPath(sourceX: number, sourceY: number, targetX: number, targetY: number) {
  return `M ${sourceX} ${sourceY} C ${sourceX + 60} ${sourceY}, ${targetX} ${targetY - 90}, ${targetX} ${targetY}`
}

function fileName(path: string) {
  return path.slice(path.lastIndexOf('/') + 1)
}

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
      <div v-if="analysis" class="graph-controls">
        <label class="graph-scope">
          <select v-model="scope" aria-label="Graph scope">
            <option value="project">Whole project</option>
            <option value="entry" :disabled="!dependencies?.entryPath">From entry point</option>
            <option value="file" :disabled="!selectedPath">Selected file</option>
            <option value="folder" :disabled="!selectedPath">Selected folder</option>
          </select>
          <ChevronDown aria-hidden="true" />
        </label>
        <button
          v-if="graph?.nodes.length"
          type="button"
          aria-label="Zoom out"
          :disabled="!flow"
          @click="flow?.zoomOut()"
        >
          −
        </button>
        <button
          v-if="graph?.nodes.length"
          type="button"
          aria-label="Zoom in"
          :disabled="!flow"
          @click="flow?.zoomIn()"
        >
          +
        </button>
        <button
          v-if="graph?.nodes.length"
          type="button"
          :disabled="!flow"
          @click="flow?.fitView({ maxZoom: 1 })"
        >
          Fit view
        </button>
      </div>
    </header>

    <p v-if="error" class="graph-message" role="alert">{{ error }}</p>
    <p v-else-if="!analysis" class="graph-message" role="status">Analyzing project…</p>
    <p v-else-if="tooLarge" class="graph-message">
      This scope contains {{ graph?.fileCount }} files. Choose a scope with up to
      {{ MAX_GRAPH_FILES }} files.
    </p>
    <p v-else-if="!graph?.nodes.length" class="graph-message">No files to display.</p>

    <div v-else-if="canvasOpened && graph" class="graph-canvas">
      <VueFlow
        :key="graphKey"
        :nodes="graph.nodes"
        :edges="graph.edges"
        fit-view-on-init
        :min-zoom="0.05"
        :max-zoom="2"
        :node-drag-threshold="4"
        :nodes-connectable="false"
        :nodes-focusable="false"
        :edges-focusable="false"
        :edges-updatable="false"
        :elements-selectable="false"
        :delete-key-code="null"
        :zoom-on-double-click="false"
        default-marker-color="var(--color-text-muted)"
        @init="flow = $event"
      >
        <template #node-entry>
          <div class="entry-marker">
            Entry point
            <Handle id="bottom" type="source" :position="Position.Bottom" />
          </div>
        </template>
        <template #node-layer="{ data }">
          <div class="graph-layer">{{ data.label }}</div>
        </template>
        <template #node-default="{ id }">
          <template v-for="position in positions" :key="position">
            <Handle :id="position" type="target" :position="position" />
            <Handle :id="position" type="source" :position="position" />
          </template>
          <button
            type="button"
            class="graph-node"
            :class="{ 'is-current': id === selectedPath, 'is-related': relatedPaths.has(id) }"
            :aria-current="id === selectedPath ? 'true' : undefined"
            :aria-label="id"
            :title="id"
            @click.stop="emit('select', id)"
          >
            <FileIcon :path="id" />
            <span class="graph-file">
              <strong>{{ fileName(id) }}</strong>
              <small>{{ folderOf(id) || '/' }}</small>
            </span>
          </button>
        </template>
        <template #edge-loop="{ id, sourceX, sourceY, targetX, targetY, markerEnd }">
          <BaseEdge
            :id="id"
            :path="loopPath(sourceX, sourceY, targetX, targetY)"
            :marker-end="markerEnd"
          />
        </template>
      </VueFlow>
    </div>
    <footer v-if="graph?.nodes.length" class="graph-legend">
      <span>{{ graph.fileCount }} {{ graph.fileCount === 1 ? 'file' : 'files' }}</span>
      <span v-if="hasCycles" class="legend-cycle">Circular dependency</span>
      <span v-if="hasTypeImports" class="legend-type">Type-only import</span>
    </footer>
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
  flex-wrap: wrap;
  gap: var(--space-1);
}

.graph-controls button,
.graph-scope select {
  min-width: 32px;
  padding: var(--space-1) var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  font-size: var(--text-xs);
}

.graph-scope {
  position: relative;
  display: flex;
}

.graph-scope select {
  appearance: none;
  padding-inline-end: 26px;
}

.graph-scope select:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 1px;
}

.graph-scope svg {
  position: absolute;
  inset-inline-end: var(--space-2);
  top: 50%;
  width: 13px;
  height: 13px;
  transform: translateY(-50%);
  pointer-events: none;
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
  height: clamp(420px, 65vh, 720px);
  background: radial-gradient(circle, var(--color-border) 1px, transparent 1px) 0 0 / 16px 16px;
  color: var(--color-text-muted);
}

.graph-canvas :deep(.vue-flow__edge-path) {
  stroke: currentColor;
  stroke-width: 1.5;
}

.graph-canvas :deep(.cycle-edge .vue-flow__edge-path) {
  stroke: var(--color-icon-folder);
}

.graph-canvas :deep(.type-edge .vue-flow__edge-path) {
  stroke-dasharray: 4 4;
}

.graph-canvas :deep(.entry-edge .vue-flow__edge-path) {
  stroke: var(--color-primary);
  stroke-width: 2;
}

.graph-canvas :deep(.vue-flow__handle) {
  opacity: 0;
  pointer-events: none;
}

/* Separate arrows that run in opposite directions between the same two nodes. */
.graph-canvas :deep(:is(.vue-flow__handle-top.target, .vue-flow__handle-bottom.source)) {
  left: calc(50% + 9px);
}

.graph-canvas :deep(:is(.vue-flow__handle-top.source, .vue-flow__handle-bottom.target)) {
  left: calc(50% - 9px);
}

.graph-canvas :deep(:is(.vue-flow__handle-left.target, .vue-flow__handle-right.source)) {
  top: calc(50% + 9px);
}

.graph-canvas :deep(:is(.vue-flow__handle-left.source, .vue-flow__handle-right.target)) {
  top: calc(50% - 9px);
}

.graph-node {
  display: flex;
  gap: var(--space-2);
  width: 208px;
  height: 58px;
  align-items: center;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-text-muted);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font-size: var(--text-xs);
  text-align: left;
  cursor: inherit;
}

.graph-file {
  display: grid;
  min-width: 0;
}

.graph-file :is(strong, small) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.graph-file strong {
  font-weight: var(--weight-semibold);
}

.graph-file small {
  color: var(--color-text-muted);
  font-size: 11px;
}

.graph-layer {
  display: grid;
  align-content: center;
  width: 116px;
  min-height: 58px;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  text-align: right;
}

.entry-marker {
  width: 208px;
  padding: var(--space-1);
  color: var(--color-selected-text);
  text-align: center;
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
}

.graph-legend {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-4);
  padding: var(--space-2) var(--space-4);
  border-top: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

.legend-cycle::before,
.legend-type::before {
  display: inline-block;
  width: 16px;
  margin-inline-end: var(--space-2);
  border-top: 2px solid var(--color-icon-folder);
  vertical-align: middle;
  content: '';
}

.legend-type::before {
  border-top: 2px dashed currentColor;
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

@media (max-width: 768px) {
  .graph-canvas {
    height: clamp(320px, 56vh, 500px);
  }
}
</style>
