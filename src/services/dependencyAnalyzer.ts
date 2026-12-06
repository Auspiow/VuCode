import type { AnalysisResult, DependencyEdge, SourceFile } from '../types/project'
import { resolveSpecifier } from '../utils/pathResolver'
import { parseModuleReferences } from './importParser'

export function analyzeDependencies(files: readonly SourceFile[]): AnalysisResult {
  const paths = new Set(files.map(({ path }) => path))
  const nodes = [...paths].map((id) => ({ id, label: id.slice(id.lastIndexOf('/') + 1) }))
  const edges = new Map<string, DependencyEdge>()
  const diagnostics: AnalysisResult['diagnostics'] = []

  for (const { path, content } of files) {
    const { references, errors } = parseModuleReferences({ path, content })
    for (const message of errors) diagnostics.push({ path, message })

    for (const reference of references) {
      const id = JSON.stringify([path, reference.specifier, reference.kind, reference.typeOnly])
      if (edges.has(id)) continue

      edges.set(id, {
        id,
        source: path,
        ...reference,
        ...resolveSpecifier(path, reference.specifier, paths),
      })
    }
  }

  return { nodes, edges: [...edges.values()], diagnostics }
}
