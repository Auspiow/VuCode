import ts from 'typescript'
import { parse } from 'vue/compiler-sfc'

import type { ModuleReference, SourceFile } from '../types/project'

interface ParseResult {
  references: ModuleReference[]
  errors: string[]
}

function readScript(path: string, content: string): ModuleReference[] {
  const ast = ts.createSourceFile(path, content, ts.ScriptTarget.Latest)
  const references: ModuleReference[] = []

  for (const node of ast.statements) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause
      const bindings = clause?.namedBindings
      const namedTypes =
        !clause?.name &&
        bindings &&
        ts.isNamedImports(bindings) &&
        bindings.elements.length > 0 &&
        bindings.elements.every((item) => item.isTypeOnly)
      const typeOnly = Boolean(clause?.isTypeOnly || namedTypes)

      references.push({
        specifier: node.moduleSpecifier.text,
        kind: typeOnly ? 'type' : 'runtime',
        typeOnly,
      })
    } else if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const clause = node.exportClause
      const namedTypes =
        clause &&
        ts.isNamedExports(clause) &&
        clause.elements.length > 0 &&
        clause.elements.every((item) => item.isTypeOnly)

      references.push({
        specifier: node.moduleSpecifier.text,
        kind: 're-export',
        typeOnly: Boolean(node.isTypeOnly || namedTypes),
      })
    }
  }

  return references
}

export function parseModuleReferences(file: SourceFile): ParseResult {
  const references: ModuleReference[] = []
  const errors: string[] = []
  const path = file.path.toLowerCase()

  try {
    if (path.endsWith('.vue')) {
      const parsed = parse(file.content, { filename: file.path, sourceMap: false })
      errors.push(
        ...parsed.errors.map((error) => (typeof error === 'string' ? error : error.message)),
      )

      for (const block of [parsed.descriptor.script, parsed.descriptor.scriptSetup]) {
        if (!block) continue

        const lang = (block.lang ?? 'js').toLowerCase()
        if (block.src) {
          errors.push('External Vue script blocks are not analyzed.')
        } else if (/^(js|jsx|ts|tsx)$/.test(lang)) {
          references.push(...readScript(`${path}.${lang}`, block.content))
        } else {
          errors.push(`Unsupported Vue script language: ${lang}`)
        }
      }
    } else if (/\.(tsx?|jsx?|[cm][jt]s)$/.test(path)) {
      references.push(...readScript(path, file.content))
    }
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error))
  }

  return { references, errors }
}
