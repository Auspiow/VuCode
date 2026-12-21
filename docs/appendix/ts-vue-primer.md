---
title: TypeScript / Vue 3 关键语法速查
description: 速查 VuCode 源码中高频出现的 TypeScript 与 Vue 3 Composition API 核心模式。
---

# TypeScript / Vue 3 关键语法速查

本附录汇总了阅读和编写 VuCode 时最常遇到的语言与框架特性，方便随时查阅。

---

## 1. TypeScript 高频模式

### 可辨识联合类型（Discriminated Union）

通过共享字面量字段（如 `kind`）让 TypeScript 自动收窄类型：

```ts
export type FileTreeNode =
  | { kind: 'file'; name: string; path: string }
  | { kind: 'directory'; name: string; path: string; children: FileTreeNode[] }

function countNodes(node: FileTreeNode): number {
  if (node.kind === 'file') return 1
  // 此处 TS 已自动收窄为 directory，安全访问 node.children
  return 1 + node.children.reduce((sum, child) => sum + countNodes(child), 0)
}
```

### `noUncheckedIndexedAccess` 与安全取值

VuCode 在 `tsconfig.app.json` 中开启了 `"noUncheckedIndexedAccess": true`：通过索引访问数组 `arr[0]` 得到的是 `T | undefined`。推荐用可选链 `?.` 与空值合并 `??` 处理：

```ts
const firstPath = project.files[0]?.path ?? null
```

### `Map` 与 `Set` 替代重复线性查找

当需要根据路径频繁查找或判重时，用 `Map` / `Set`（$O(1)$）替代在循环里反复 `.find()` / `.includes()`（$O(n)$）：

```ts
const filesByPath = new Map(project.files.map((file) => [file.path, file]))
const existing = new Set(project.files.map(({ path }) => path))
```

### `readonly` 与函数式数组处理

给纯函数参数加上 `readonly SourceFile[]`，从类型层面阻止函数意外原地修改（mutate）调用方传入的数组。

---

## 2. Vue 3 Composition API 高频模式

| API | 在 VuCode 中的典型用法 |
| :--- | :--- |
| `ref` / `computed` | 最小原始状态用 `ref`，派生视图数据一律用 `computed` |
| `shallowRef` | 存放大体积整体替换对象（`SourceProject`、`AnalysisResult`），避免深层代理开销 |
| `defineProps<T>()` | 基于 TypeScript 接口声明组件输入 |
| `defineModel<T>()` | 简化双向绑定（如 `FileTypeFilter`、工作台 `paneWidths`） |
| `useTemplateRef<T>()` | Vue 3.5 推荐写法，类型安全地获取模板 DOM 引用（`workspace`、`exportDialog`） |
| `defineAsyncComponent` | 延迟按需加载重量级组件（如 `DependencyGraph.vue`） |
| `onScopeDispose` | 在 Composable 内部注册清理函数（如取消未完成的导入任务），不强依赖组件生命周期 |
| `watch(..., { immediate: true })` | 初始化时同步执行一次副作用（如自动将 URL 当前文件加入已打开标签页） |

---

## 3. 异步与浏览器原生 API

- **`AbortController` / `AbortSignal`**：统一取消过期的目录/ZIP 导入任务，防止慢请求覆盖新状态。
- **`new Worker(new URL('...', import.meta.url), { type: 'module' })`**：Vite 原生支持的 Module Worker 写法，开发和生产打包都能自动解析与打包 Worker 依赖。
- **原生 `<dialog>`**：通过 `dialog.showModal()` / `dialog.close()` 与 `<form method="dialog">` 实现零依赖的无障碍确认对话框。
