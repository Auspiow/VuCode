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
