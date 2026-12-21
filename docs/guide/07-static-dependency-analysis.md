---
title: 07 · 基于 AST 的静态依赖分析器与 Web Worker
description: 告别脆弱的正则表达式，直接复用 TypeScript 与 Vue SFC 编译器在浏览器内解析模块引用，编写路径解析器，并用 6 行代码将重计算卸载到 Web Worker 后台线程。
---

# 07 · 基于 AST 的静态依赖分析器与 Web Worker

从这一章开始，我们进入 VuCode 最酷、最有含金量的核心引擎：**在纯浏览器里，把整个前端项目的静态模块依赖网络解析出来！**

如果你直接跟 AI 说：“帮我写个依赖分析器，提取项目里所有 import”，90% 的 AI 会给你写出一段用**正则表达式**匹配 `import ... from '...'` 的代码。看上去能跑，实则一碰真实项目就到处翻车：
- 注释里写的 `// import foo from './old'` 被当成真依赖；
- 代码示例字符串里的 `'import a from "b"'` 被误报；
- `import { type SourceFile } from './types'` 分不清是类型导入还是运行时导入；
- `.vue` 文件里同时写了 `<script>` 和 `<script setup lang="ts">`，正则直接抓瞎。

**工程师的解法**：我们手里本来就有现成的工业级编译器——`typescript` 和 `vue/compiler-sfc`！直接用它们把源码转成 **AST（抽象语法树）**，零误报、零黑魔法。

---

## Step 1：先设计清晰的“三段式流水线”与数据契约

```mermaid
flowchart LR
  Files["SourceFile[]"] --> Worker["workers/dependencyAnalysis.ts<br/>后台线程（不卡界面）"]
  Worker --> Analyzer["services/dependencyAnalyzer.ts<br/>总调度与去重"]
  Analyzer --> Parser["services/importParser.ts<br/>Vue SFC + TS AST 解析"]
  Parser --> Refs["ModuleReference[]<br/>runtime / type / re-export"]
  Refs --> Resolver["utils/pathResolver.ts<br/>@ / 相对路径 / 扩展名补全"]
  Resolver --> Result["AnalysisResult<br/>nodes + edges + diagnostics"]
```

先在 `src/types/project.ts` 补齐分析阶段的数据契约（先定类型，再派 AI 写实现）：

```ts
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
```

看看这组契约把所有概念界定得多清楚：
- **`kind`**：这条引用是普通运行时导入（`runtime`）、纯类型导入（`type`），还是二次转发导出（`re-export`，如 `export * from './utils'`）？
- **`resolution`**：这条引用指向项目内部文件（`internal`）、第三方 npm 包（`external`，如 `vue`、`shiki`），还是找不到的断链（`unresolved`）？
- **`diagnostics`**：如果某个文件语法写坏了，或者 `.vue` 用了不支持的脚本语言，不崩掉整个分析，而是诚实记入诊断数组展示给用户。

---

## Step 2：拆解三个纯函数模块的原理

### 模块 1：`src/services/importParser.ts`（AST 解析器）
1. 遇到 `.vue` 文件：调用 `vue/compiler-sfc` 的 `parse(file.content)`，取出 `descriptor.script` 和 `descriptor.scriptSetup` 两个代码块；如果是外链 `<script src="...">` 或非 JS/TS 语言，写入 `errors` 诊断。
2. 遇到 JS/TS 脚本（或从 `.vue` 提取出来的脚本）：调用 `ts.createSourceFile(path, content, ts.ScriptTarget.Latest)` 得到顶层语句列表 `ast.statements`：
   - 遇到 `ts.isImportDeclaration(node)`：判断是不是 `import type ...` 或全部命名导入都带 `type` 关键字（`import { type A, type B } from '...'`），精准区分 `type` 与 `runtime`；
   - 遇到 `ts.isExportDeclaration(node)` 且带 `moduleSpecifier`（如 `export { x } from './y'`）：记为 `re-export`。

> **小知识**：因为 `typescript` 运行在浏览器里参与解析，所以请把 `typescript` 放在 `package.json` 的 `dependencies`（而不是仅在 `devDependencies`）中，语义更准确。

### 模块 2：`src/utils/pathResolver.ts`（路径解析器）
给定当前文件路径 `source`（如 `src/components/AppHeader.vue`）、模块说明符 `specifier`（如 `../types/project`）和项目所有文件路径集合 `paths: ReadonlySet<string>`：
1. **非法/特殊路径直接标为 `unresolved`**：空字符串、带 `?`/`#`/`\`、绝对路径 `/`、协议头 `http:` 等；
2. **判断路径类别**：
   - `@/` 开头 → 映射为 `src/...`；
   - `./` 或 `../` 开头 → 拼到 `source` 所在目录后做路径规范化（`normalizePath`：处理 `.` 和 `..`，如果 `..` 越出了项目根目录直接返回 `null` 标为 `unresolved`！）；
   - 其他（如 `vue`、`@vue-flow/core`）→ 直接返回 `{ target: specifier, resolution: 'external' }`。
3. **补全扩展名与 `index`**：依次在 `paths` 集合中查找：原路径 → 补全 `.ts`/`.tsx`/`.js`/`.jsx`/`.vue` 等后缀 → 目录下的 `index.ts`/`index.js`/`index.vue` 等。命中即 `internal`，都没命中即 `unresolved`。

### 模块 3：`src/services/dependencyAnalyzer.ts`（组装与去重）
遍历所有 `SourceFile`，调用 `parseModuleReferences` 和 `resolveSpecifier`，用确定性键 `JSON.stringify([path, specifier, kind, typeOnly])` 去重，汇总出 `AnalysisResult`。

---

## Step 3：为什么只要 6 行代码就能放进 Web Worker？

对包含几百个文件的项目跑 TypeScript AST 解析可能需要几百毫秒。如果在浏览器主线程同步跑，用户点文件、滚代码会瞬间卡顿。

**Web Worker** 是浏览器提供的独立后台线程：主线程通过 `worker.postMessage(files)` 把文件数组发给后台，算完后再 `self.postMessage(result)` 发回主线程。

正是因为前面我们把 `analyzeDependencies` 写成了**零 Vue、零 DOM 依赖的纯函数**，新建 `src/workers/dependencyAnalysis.ts` 只需要 **6 行代码**：

```ts
import { analyzeDependencies } from '../services/dependencyAnalyzer'
import type { SourceFile } from '../types/project'

self.addEventListener('message', ({ data }: MessageEvent<SourceFile[]>) => {
  self.postMessage(analyzeDependencies(data))
})
```

在 `ProjectWorkspace.vue` 中用 Vite 原生支持的 Module Worker 语法启动它，并在收到结果或组件卸载时立即 `terminate()` 释放线程：

```ts
const analysis = shallowRef<AnalysisResult>()
const analysisError = ref('')
let worker: Worker | undefined

function stopAnalysis() {
  worker?.terminate()
  worker = undefined
}

onMounted(() => {
  try {
    worker = new Worker(new URL('../workers/dependencyAnalysis.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = ({ data }: MessageEvent<AnalysisResult>) => {
      analysis.value = data
      stopAnalysis()
    }
    worker.onerror = () => {
      analysisError.value = 'Could not analyze project dependencies.'
      stopAnalysis()
    }
    worker.onmessageerror = worker.onerror
    worker.postMessage(props.project.files)
  } catch {
    analysisError.value = 'Could not analyze project dependencies.'
    stopAnalysis()
  }
})

onBeforeUnmount(stopAnalysis)
```

---

## Step 4：给 AI 下达「约束型任务单」

```text
请帮我实现基于 AST 的静态依赖分析管线与 Web Worker，严格遵守以下要求：

## 1. 新建 src/services/importParser.ts（纯 TS）
- 严禁使用正则表达式提取 import/export！必须使用 `typescript` 的 `ts.createSourceFile` 与 `vue/compiler-sfc` 的 `parse`
- 支持 `.vue`（同时读取 `<script>` 与 `<script setup>`，对 `src` 外链或不支持的 lang 写入 errors 而不抛错）及 `.ts/.tsx/.js/.jsx/.mjs/.cjs/.mts/.cts`
- 准确区分 `runtime`、`type`（含 `import type` 和全部内联 `import { type A }`）、`re-export`（含 `typeOnly` 标记）
- 对单个文件的解析异常做 try/catch 收集进 `errors`

## 2. 新建 src/utils/pathResolver.ts（纯 TS，禁止使用 node:path）
- 签名：`resolveSpecifier(source: string, specifier: string, paths: ReadonlySet<string>)`
- 支持 `@/` 映射到 `src/`、相对路径 `./` 与 `../` 规范化（`..` 越出根目录返回 unresolved）、自动尝试扩展名及目录 `index.*`
- 裸模块名标为 `external`，带 `?`/`#`/`\` 或协议头的标为 `unresolved`

## 3. 新建 src/services/dependencyAnalyzer.ts 与 src/workers/dependencyAnalysis.ts
- 组装 `AnalysisResult`（nodes、去重后的 edges、diagnostics），并包装进 6 行的 Module Worker

## 4. 新建测试 tests/pathResolver.test.ts 与 tests/dependencyAnalysis.test.ts
- 必须覆盖：注释中的假 import 不被提取、`import { type A }` vs `import { type A, b }`、Vue 双 script 块、`../` 越界、`@/` 别名、目录 index 补全、重复引用去重

## 5. 在 src/components/ProjectWorkspace.vue 中接入 Worker
- 使用 `shallowRef<AnalysisResult>()` 接收结果，在收到结果和 `onBeforeUnmount` 时调用 `worker.terminate()`
```

---

## Step 5：AI 代码审查排雷（Checklist）

- [ ] **打开 `importParser.ts`**：确认没有出现任何用正则解析 `import` 的偷懒写法，且同时遍历了 `descriptor.script` 和 `descriptor.scriptSetup`。
- [ ] **打开 `pathResolver.ts`**：确认没有 `import path from 'node:path'`（在浏览器 Worker 里直接崩溃！），且测试了 `../../..` 越界返回 `unresolved`。
- [ ] **打开 `ProjectWorkspace.vue`**：确认 Worker 路径写的是标准静态形式 `new Worker(new URL('../workers/dependencyAnalysis.ts', import.meta.url), { type: 'module' })`（如果写成变量拼接，Vite 生产打包会找不到 Worker 文件！）。
- [ ] **确认 `worker.terminate()`**：切项目或组件销毁时，不能让旧的后台 Worker 一直挂着吃内存。

---

## Step 6：本章验收与提交

```bash
pnpm type-check
pnpm test
```

确认 `tests/pathResolver.test.ts` 与 `tests/dependencyAnalysis.test.ts` 全部通过后，提交里程碑：

```bash
git add .
git commit -m "feat: implement AST-based static dependency analysis in a Web Worker"
```
