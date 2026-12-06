import { analyzeDependencies } from '../services/dependencyAnalyzer'
import type { SourceFile } from '../types/project'

self.addEventListener('message', ({ data }: MessageEvent<SourceFile[]>) => {
  self.postMessage(analyzeDependencies(data))
})
