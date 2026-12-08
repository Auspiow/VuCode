import { MarkerType, type Edge, type Node } from '@vue-flow/core'

import type { AnalysisResult } from '../types/project'
import { rankDependencies } from './dependencyLayers'

export type GraphScope = 'project' | 'entry' | 'file' | 'folder'

interface Link {
  id: string
  source: string
  target: string
  typeOnly: boolean
}

export const ENTRY_NODE_ID = 'graph:entry'
export const MAX_GRAPH_FILES = 200
const COLUMN_GAP = 258
const ROW_GAP = 128
const MAX_ROW_FILES = 4

export function createDependencyGraph(result: AnalysisResult, entry: string | null) {
  const files = new Set(result.nodes.map(({ id }) => id))
  const outgoing = new Map([...files].map((id) => [id, new Set<string>()]))
  const incoming = new Map([...files].map((id) => [id, new Set<string>()]))
  const links = new Map<string, Link>()

  for (const { source, target, resolution, typeOnly } of result.edges) {
    if (resolution !== 'internal' || !files.has(source) || !files.has(target)) continue

    const id = JSON.stringify([source, target])
    const existing = links.get(id)
    links.set(id, { id, source, target, typeOnly: (existing?.typeOnly ?? true) && typeOnly })
    outgoing.get(source)?.add(target)
    incoming.get(target)?.add(source)
  }

  const entryPath = entry && files.has(entry) ? entry : null
  const entryFiles = new Set<string>()
  if (entryPath) {
    entryFiles.add(entryPath)
    for (const path of entryFiles) {
      for (const target of outgoing.get(path) ?? []) entryFiles.add(target)
    }
  }

  return { files, outgoing, incoming, links, entryPath, entryFiles }
}

type DependencyGraph = ReturnType<typeof createDependencyGraph>

export function folderOf(path: string) {
  return path.slice(0, path.lastIndexOf('/') + 1)
}

function filesInScope(graph: DependencyGraph, scope: GraphScope, context: string | null) {
  if (scope === 'project') return graph.files
  if (scope === 'entry') return graph.entryFiles
  if (context === null) return new Set<string>()

  if (scope === 'folder') {
    return new Set(
      [...graph.files].filter((path) => (context ? path.startsWith(context) : !path.includes('/'))),
    )
  }

  if (!graph.files.has(context)) return new Set<string>()
  return new Set([
    ...(graph.incoming.get(context) ?? []),
    context,
    ...(graph.outgoing.get(context) ?? []),
  ])
}

function layoutSection(
  paths: string[],
  graph: DependencyGraph,
  startY: number,
  nodes: Node[],
  linkedCycles: Set<string>,
  separate: boolean,
) {
  const sectionFiles = new Set(paths)
  const outgoing = new Map(
    paths.map((path) => [
      path,
      [...(graph.outgoing.get(path) ?? [])].filter((target) => sectionFiles.has(target)),
    ]),
  )
  const { components, componentByPath } = rankDependencies(outgoing)
  const layers = new Map<number, string[]>()
  for (const { paths: members, rank } of components) {
    const layer = layers.get(rank) ?? []
    layer.push(...members)
    layers.set(rank, layer)
  }

  for (const [source, targets] of outgoing) {
    for (const target of targets) {
      if (componentByPath.get(source) === componentByPath.get(target)) {
        linkedCycles.add(JSON.stringify([source, target]))
      }
    }
  }

  let y = startY
  const xByPath = new Map<string, number>()
  for (const [rank, layer] of [...layers].sort(([a], [b]) => a - b)) {
    const parentCenters = new Map<string, number>()
    for (const path of layer) {
      const parents = [...(graph.incoming.get(path) ?? [])]
        .map((parent) => xByPath.get(parent))
        .filter((x): x is number => x !== undefined)
      if (parents.length) {
        parentCenters.set(path, parents.reduce((sum, x) => sum + x, 0) / parents.length)
      }
    }
    layer.sort(
      (a, b) => (parentCenters.get(a) ?? 0) - (parentCenters.get(b) ?? 0) || a.localeCompare(b),
    )

    const width = Math.min(layer.length, MAX_ROW_FILES)
    nodes.push({
      id: `graph:layer:${separate}:${rank}`,
      type: 'layer',
      draggable: false,
      position: { x: (-(width - 1) * COLUMN_GAP) / 2 - 136, y },
      data: { label: separate && rank === 0 ? 'Outside entry tree' : `Layer ${rank + 1}` },
    })

    for (let offset = 0; offset < layer.length; offset += MAX_ROW_FILES) {
      const row = layer.slice(offset, offset + MAX_ROW_FILES)
      row.forEach((id, column) => {
        const x = (column - (row.length - 1) / 2) * COLUMN_GAP
        nodes.push({ id, position: { x, y } })
        xByPath.set(id, x)
      })
      y += ROW_GAP
    }
  }
  return y
}

function graphEdge(link: Link, from: Node, to: Node, cyclic: boolean): Edge {
  const edge: Edge = {
    id: link.id,
    source: link.source,
    target: link.target,
    type: 'smoothstep',
    class: [cyclic ? 'cycle-edge' : '', link.typeOnly ? 'type-edge' : ''].filter(Boolean).join(' '),
    markerEnd: cyclic
      ? { type: MarkerType.ArrowClosed, color: 'var(--color-icon-folder)' }
      : MarkerType.ArrowClosed,
  }

  if (from.id === to.id) {
    return { ...edge, type: 'loop', sourceHandle: 'right', targetHandle: 'top' }
  }
  if (from.position.y === to.position.y) {
    const forward = from.position.x < to.position.x
    return {
      ...edge,
      sourceHandle: forward ? 'right' : 'left',
      targetHandle: forward ? 'left' : 'right',
    }
  }

  const forward = from.position.y < to.position.y
  return {
    ...edge,
    sourceHandle: forward ? 'bottom' : 'top',
    targetHandle: forward ? 'top' : 'bottom',
  }
}

export function toGraph(
  graph: DependencyGraph,
  scope: GraphScope,
  context: string | null,
): { nodes: Node[]; edges: Edge[]; fileCount: number } {
  const files = filesInScope(graph, scope, context)
  const nodes: Node[] = []
  const edges: Edge[] = []
  if (!files.size || files.size > MAX_GRAPH_FILES) return { nodes, edges, fileCount: files.size }

  const paths = [...files].sort()
  const linkedCycles = new Set<string>()
  if (scope === 'project' && graph.entryPath) {
    const entryTree = paths.filter((path) => graph.entryFiles.has(path))
    const otherFiles = paths.filter((path) => !graph.entryFiles.has(path))
    const otherY = layoutSection(entryTree, graph, 0, nodes, linkedCycles, false)
    layoutSection(otherFiles, graph, otherY + 32, nodes, linkedCycles, true)
  } else {
    layoutSection(paths, graph, 0, nodes, linkedCycles, false)
  }

  const nodesById = new Map(nodes.map((node) => [node.id, node]))
  const entry = graph.entryPath ? nodesById.get(graph.entryPath) : undefined
  if (entry) {
    nodes.push({
      id: ENTRY_NODE_ID,
      type: 'entry',
      position: { x: entry.position.x, y: entry.position.y - 64 },
      draggable: false,
    })
    edges.push({
      id: ENTRY_NODE_ID,
      source: ENTRY_NODE_ID,
      target: entry.id,
      sourceHandle: 'bottom',
      targetHandle: 'top',
      class: 'entry-edge',
      markerEnd: { type: MarkerType.ArrowClosed, color: 'var(--color-primary)' },
      type: 'straight',
    })
  }

  for (const link of graph.links.values()) {
    const source = nodesById.get(link.source)
    const target = nodesById.get(link.target)
    if (source && target) edges.push(graphEdge(link, source, target, linkedCycles.has(link.id)))
  }

  return { nodes, edges, fileCount: files.size }
}
