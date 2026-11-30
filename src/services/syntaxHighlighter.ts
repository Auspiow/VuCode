import { codeToTokens } from 'shiki/bundle/web'
import type { SourceFile } from '../types/project'

type SupportedLanguage =
  'vue' | 'typescript' | 'javascript' | 'css' | 'json' | 'html' | 'markdown' | 'text'

const languageMap: Partial<Record<string, SupportedLanguage>> = {
  vue: 'vue',
  ts: 'typescript',
  js: 'javascript',
  css: 'css',
  json: 'json',
  html: 'html',
  md: 'markdown',
}

const THEME = 'github-dark'

export interface CodeToken {
  content: string
  color?: string
}

export function getFileLanguage(path: string): SupportedLanguage {
  const extension = path.split('.').pop()?.toLowerCase() ?? ''

  return languageMap[extension] ?? 'text'
}

export async function highlightFile(file: SourceFile): Promise<CodeToken[][]> {
  const { tokens } = await codeToTokens(file.content.replace(/\r\n?/g, '\n'), {
    lang: getFileLanguage(file.path),
    theme: THEME,
  })

  return tokens
}
