export interface SourceFile {
  path: string
  content: string
}

export interface SourceProject {
  name: string
  entry: string
  files: SourceFile[]
}