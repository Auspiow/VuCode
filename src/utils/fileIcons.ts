import type { IconifyIcon } from '@iconify/vue'

import vueIcon from '@iconify-icons/vscode-icons/file-type-vue'
import tsIcon from '@iconify-icons/vscode-icons/file-type-typescript'
import jsIcon from '@iconify-icons/vscode-icons/file-type-js'
import cssIcon from '@iconify-icons/vscode-icons/file-type-css'
import htmlIcon from '@iconify-icons/vscode-icons/file-type-html'
import jsonIcon from '@iconify-icons/vscode-icons/file-type-json'
import markdownIcon from '@iconify-icons/vscode-icons/file-type-markdown'
import pythonIcon from '@iconify-icons/vscode-icons/file-type-python'
import svgIcon from '@iconify-icons/vscode-icons/file-type-svg'
import npmIcon from '@iconify-icons/vscode-icons/file-type-npm'
import viteIcon from '@iconify-icons/vscode-icons/file-type-vite'
import gitIcon from '@iconify-icons/vscode-icons/file-type-git'
import defaultIcon from '@iconify-icons/vscode-icons/default-file'

// Match specific file names first.
const filenameIcons: Record<string, IconifyIcon | undefined> = {
  'package.json': npmIcon,
  'package-lock.json': npmIcon,
  'vite.config.ts': viteIcon,
  'vite.config.js': viteIcon,
  '.gitignore': gitIcon,
  '.gitattributes': gitIcon,
}

// Match file extensions.
const extensionIcons: Record<string, IconifyIcon | undefined> = {
  vue: vueIcon,
  ts: tsIcon,
  tsx: tsIcon,
  js: jsIcon,
  mjs: jsIcon,
  cjs: jsIcon,
  css: cssIcon,
  html: htmlIcon,
  json: jsonIcon,
  md: markdownIcon,
  py: pythonIcon,
  svg: svgIcon,
}

export function getFileIcon(path: string): IconifyIcon {
  const filename = (path.split('/').pop() ?? '').toLowerCase()

  const extension = filename.includes('.') ? (filename.split('.').pop() ?? '') : ''

  return filenameIcons[filename] ?? extensionIcons[extension] ?? defaultIcon
}
