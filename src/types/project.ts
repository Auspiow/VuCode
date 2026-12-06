export interface SourceFile {
  path: string
  content: string
}

export interface SourceProject {
  name: string
  entry: string | null
  files: SourceFile[]
}

export interface FileNode {
  kind: 'file'
  name: string
  path: string
}

export interface DirectoryNode {
  kind: 'directory'
  name: string
  path: string
  children: FileTreeNode[]
}

export type FileTreeNode = FileNode | DirectoryNode

export type DependencyKind = 'runtime' | 'type' | 're-export'
export type Resolution = 'internal' | 'external' | 'unresolved'

export interface ModuleReference {
  specifier: string
  kind: DependencyKind
  typeOnly: boolean
}

export interface DependencyEdge extends ModuleReference {
  id: string
  source: string
  target: string
  resolution: Resolution
}

export interface AnalysisResult {
  nodes: { id: string; label: string }[]
  edges: DependencyEdge[]
  diagnostics: { path: string; message: string }[]
}
