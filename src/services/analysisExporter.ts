import type { AnalysisResult } from '../types/project'

export function serializeAnalysis({ nodes, edges, diagnostics }: AnalysisResult): string {
  return JSON.stringify({ schemaVersion: 1, nodes, edges, diagnostics }, null, 2)
}

export function downloadAnalysis(result: AnalysisResult) {
  const blob = new Blob([serializeAnalysis(result)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'vucode-analysis.json'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
