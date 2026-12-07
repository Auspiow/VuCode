import { MarkerType, type Edge, type Node } from '@vue-flow/core'

import type { AnalysisResult } from '../types/project'

export function toGraph(result: AnalysisResult): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = result.nodes.map(({ id }, index) => ({
    id,
    position: { x: (index % 3) * 300, y: Math.floor(index / 3) * 112 },
  }))
  const paths = new Set(nodes.map(({ id }) => id))
  const edges = new Map<string, Edge>()

  for (const { source, target, resolution } of result.edges) {
    if (resolution !== 'internal' || !paths.has(source) || !paths.has(target)) continue

    // Several references between the same files share one visual edge.
    const id = JSON.stringify([source, target])
    edges.set(id, { id, source, target, markerEnd: MarkerType.ArrowClosed })
  }

  return { nodes, edges: [...edges.values()] }
}
