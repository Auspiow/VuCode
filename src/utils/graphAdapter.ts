import { MarkerType, type Edge, type Node } from '@vue-flow/core'

import type { AnalysisResult } from '../types/project'

export function toGraph(result: AnalysisResult): { nodes: Node[]; edges: Edge[] } {
  const columns = Math.ceil(Math.sqrt(result.nodes.length / 2))
  const nodes: Node[] = result.nodes.map(({ id }, index) => ({
    id,
    position: { x: (index % columns) * 268, y: Math.floor(index / columns) * 120 },
  }))
  const positions = new Map(nodes.map(({ id, position }) => [id, position]))
  const edges = new Map<string, Edge>()

  for (const { source, target, resolution } of result.edges) {
    const from = positions.get(source)
    const to = positions.get(target)
    if (resolution !== 'internal' || !from || !to) continue

    // Several references between the same files share one visual edge.
    const id = JSON.stringify([source, target])
    const edge = { id, source, target, markerEnd: MarkerType.ArrowClosed }
    if (source === target) {
      edges.set(id, { ...edge, type: 'loop', sourceHandle: 'right', targetHandle: 'top' })
    } else if (from.y === to.y) {
      const forward = from.x < to.x
      edges.set(id, {
        ...edge,
        sourceHandle: forward ? 'right' : 'left',
        targetHandle: forward ? 'left' : 'right',
      })
    } else {
      const forward = from.y < to.y
      edges.set(id, {
        ...edge,
        sourceHandle: forward ? 'bottom' : 'top',
        targetHandle: forward ? 'top' : 'bottom',
      })
    }
  }

  return { nodes, edges: [...edges.values()] }
}
