import type { SourceFile, FileTreeNode, DirectoryNode } from '../types/project'

export function buildFileTree(files: SourceFile[]): FileTreeNode[] {
  const root: FileTreeNode[] = []

  for (const file of files) {
    const parts = file.path.split('/')
    const fileName = parts.pop()

    if (!fileName) continue

    let siblings = root
    let currentPath = ''

    for (const name of parts) {
      currentPath = currentPath ? `${currentPath}/${name}` : name

      let directory = siblings.find(
        (node): node is DirectoryNode => node.kind === 'directory' && node.name === name,
      )

      if (!directory) {
        directory = {
          kind: 'directory',
          name,
          path: currentPath,
          children: [],
        }

        siblings.push(directory)
      }

      siblings = directory.children
    }

    siblings.push({
      kind: 'file',
      name: fileName,
      path: file.path,
    })
  }

  sortNodes(root)

  return root
}

function sortNodes(nodes: FileTreeNode[]) {
  nodes.sort((a, b) => {
    if (a.kind !== b.kind) {
      return a.kind === 'directory' ? -1 : 1
    }

    return a.name.localeCompare(b.name)
  })

  for (const node of nodes) {
    if (node.kind === 'directory') {
      sortNodes(node.children)
    }
  }
}
