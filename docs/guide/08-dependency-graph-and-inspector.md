---
title: 08 · 分层拓扑布局、Vue Flow 依赖图与三栏联动检查器
description: 用适配器模式隔离第三方图库，用 Tarjan 强连通分量算法计算分层并高亮循环依赖，接入 Vue Flow 实现可聚焦的交互式依赖图与右侧双向联动检查器。
---

# 08 · 分层拓扑布局、Vue Flow 依赖图与三栏联动检查器

第 7 章我们已经拿到了精确的 `AnalysisResult`（节点、边和诊断信息），但现在它还静静躺在内存里看不见摸不着。

这一章我们要把它变成 VuCode 最震撼的视觉界面：
1. **右侧 `DependencyInspector.vue`**：选中任意文件，立刻看到它引用了谁（Project imports）、谁引用了它（Imported by）、用了哪些外部包、有没有断链或语法诊断，点任意内部文件一键跳转；
2. **中间 `DependencyGraph.vue`**：一张按架构层级从上往下整齐排开的交互式依赖图，能按 **全项目 / 入口树 / 当前文件 / 当前目录** 四种范围聚焦，还能自动标红**循环依赖**！

---

## Step 1：先隔离第三方库——为什么必须有 `graphAdapter.ts`？

先安装图渲染库：

```bash
pnpm add @vue-flow/core
```

新手最常犯的架构错误：直接在 `dependencyAnalyzer.ts` 里返回 Vue Flow 需要的 `{ id, position: { x, y }, sourceHandle, markerEnd }`。一旦这么干，你的核心分析器和 `@vue-flow/core` 就死死绑在一起了，检查器和 JSON 导出也会被迫吞下一堆图坐标垃圾字段。

**正确架构：在领域模型和图库之间架一层“适配器（Adapter）”：**

```mermaid
flowchart LR
  Result[AnalysisResult<br/>纯领域数据] --> Inspector[DependencyInspector.vue<br/>直接依赖 / 反向依赖]
  Result --> Adapter[utils/graphAdapter.ts<br/>范围筛选 + 坐标计算 + 边样式]
  Adapter --> Layers[utils/dependencyLayers.ts<br/>Tarjan 强连通分量 + 分层排名]
  Adapter --> Flow[DependencyGraph.vue<br/>只负责把 Node/Edge 交给 Vue Flow 渲染]
```

这样做带来的巨大好处：**所有复杂的筛选、分层、环路检测和坐标计算全都是纯函数，不需要启动浏览器就能用 Vitest 100% 单元测试！**

---

## Step 2：5 分钟搞懂分层算法与循环依赖检测

拿到一堆文件之间的引用箭头，怎样把它们从上到下整齐地排成 `Layer 1 → Layer 2 → Layer 3`？

- 如果图里**没有环**，这就是经典的拓扑分层：入口文件（`main.ts`）在第 1 层，它引用的 `App.vue` 在第 2 层，底层 `types/project.ts` 在最下面一层。
- **但如果真实项目里出现了循环依赖（`A → B → A`）呢？** 普通的递归拓扑排序会直接陷入**死循环栈溢出**！

**VuCode 的解法（`src/utils/dependencyLayers.ts`）**：用图论经典的 **Tarjan 强连通分量（SCC）算法**：
1. 先找出图中所有“互相可达”的节点组（一个强连通分量，简称 SCC）。比如 `A → B → A`，就把 `{A, B}` 缩成同一个分量，让它们共享同一层，永远不会死循环；
2. 缩点之后剩下的分量之间一定是一张无环图（DAG），按逆序遍历就能算出每个分量的层级 `rank`，保证跨分量的依赖边一律从上层指向更深层；
3. 回到 `graphAdapter.ts` 画边时，只要发现一条边的两端属于**同一个分量**（`componentByPath.get(source) === componentByPath.get(target)`），立刻给它挂上 `cycle-edge` 样式类高亮提醒——**循环依赖一目了然！**

### 再加上两道面向真实大项目的产品保护

1. **四种作用域切换（`GraphScope`）**：
   - `project`：整个项目（并把从入口可达的文件和“入口树之外的孤立文件”分成上下两区排版）
   - `entry`：只看从入口文件可达的核心模块
   - `file`：只看当前选中文件的直接上游 + 自身 + 直接下游（读大项目时最好用！）
   - `folder`：只看当前文件所在目录下的模块关系
2. **渲染上限保护（`MAX_GRAPH_FILES = 200`）**：如果一个巨型仓库超过 200 个文件，整库直接画出来浏览器会卡成 PPT。适配器直接返回空节点和 `fileCount`，界面友好提示用户切换到 `file` 或 `folder` 范围！

---

## Step 3：用 `defineAsyncComponent` 保护首屏体积

`@vue-flow/core` 体积不小，用户刚打开 VuCode 看代码时其实用不到它。在 `ProjectWorkspace.vue` 中结合第 6 章的 `v-if="graphOpened"` + `v-show`，再用 Vue 的异步组件懒加载：

```ts
const DependencyGraph = defineAsyncComponent(() => import('./DependencyGraph.vue'))
```

这样 `@vue-flow/core` 会被 Vite 单独拆成一个异步 chunk，只有用户真正第一次点击 **Dependency Graph** 标签页时才下载！

---

## Step 4：给 AI 下达「约束型任务单」

```text
请帮我实现分层依赖图与右侧依赖检查器，严格遵守纯函数分层与适配器模式：

## 1. 新建 src/utils/dependencyLayers.ts（纯 TS）
- 导出 `rankDependencies(outgoing: ReadonlyMap<string, readonly string[]>)`
- 使用 Tarjan 强连通分量算法将互相可达的节点折叠到同一分量中，避免循环依赖导致死循环
- 计算每个分量的层级 `rank`，保证跨分量依赖边从浅层指向深层，返回 `{ components, componentByPath }`

## 2. 新建 src/utils/graphAdapter.ts（纯 TS）
- 导出 `GraphScope = 'project' | 'entry' | 'file' | 'folder'`、`MAX_GRAPH_FILES = 200`
- 导出 `createDependencyGraph(result: AnalysisResult, entry: string | null)`：只索引 `resolution === 'internal'` 的边，构建 `outgoing`、`incoming`、`links`（合并重复边时保留 `typeOnly`）和入口可达集合 `entryFiles`
- 导出 `toGraph(graph, scope, context)`：
  - 超出 `MAX_GRAPH_FILES` 时返回空数组与 `fileCount`
  - 调用 `rankDependencies` 分层排版（每行最多 4 个节点，尽量按父节点平均 x 坐标排序减少连线交叉）
  - 标记循环依赖边（`cycle-edge`）与纯类型边（`type-edge`），并添加指向入口文件的 `ENTRY_NODE_ID` 标记节点

## 3. 新建 tests/dependencyGraph.test.ts
- 测试四种 `GraphScope`、超过 200 文件的上限保护、循环依赖 `A → B → A` 不死循环且正确标出 `cycle-edge`、自引用 `A → A`

## 4. 新建 src/components/DependencyInspector.vue 与 src/components/DependencyGraph.vue
- `DependencyInspector.vue`：展示当前文件的 Project imports、Imported by、External modules、Unresolved 及 Analysis notes；点击内部文件 emit `select(path)`；复用 `FileIcon`
- `DependencyGraph.vue`：接入 `@vue-flow/core`、提供 Scope 切换栏、超出 200 文件提示、当前选中节点高亮、点击节点 emit `select(path)`；支持视图从隐藏切回显示时自动 `fitView`
- 在 `ProjectWorkspace.vue` 中用 `defineAsyncComponent` 懒加载 `DependencyGraph`，并把两个组件的 `@select` 都连接到 `openFile`
```

---

## Step 5：AI 代码审查排雷（Checklist）

- [ ] **把外部包放进依赖图了吗？** 检查 `createDependencyGraph` 是否严格过滤了 `resolution === 'internal'`。如果把 `vue` 这种外部包也画成节点，几乎所有文件都会连向它，整张图直接变毛线团。
- [ ] **环路测试过关了吗？** 专门检查 `tests/dependencyGraph.test.ts` 里有没有 `A → B → A` 和 `A → A` 的断言。
- [ ] **三栏是不是共用同一个 `openFile`？** 无论从左侧树、顶部标签、依赖图节点还是右侧检查器点击文件，都只能通过 `openFile(path)` 去改 URL `?file=...`，绝不允许各自维护局部选中变量。
- [ ] **点左侧树 vs 点依赖图节点的体验差异**：
  - 在依赖图界面点击左侧文件树时，用户通常想看代码 → `selectFromTree` 自动切回 `code` 视图；
  - 在依赖图界面点击图节点或右侧检查器时，保持停留在 `graph` 视图并高亮新选中的节点与关系，方便连续探索！

---

## Step 6：本章验收与终极“自举时刻”

1. 运行 `pnpm type-check` 和 `pnpm test`，确认 `tests/dependencyGraph.test.ts` 全部通过；
2. **终极自举验证**：
   - 运行 `pnpm dev`，导入你正在开发的 **`VuCode` 仓库文件夹本身**；
   - 点击 **Dependency Graph** 标签页，观察从 `src/main.ts` 向下展开的整张架构图！
   - 你应该能亲眼验证第 00 章立下的五层架构铁律：`components → composables → services → utils → types` 层次分明，**零循环依赖**！
3. 提交里程碑：

```bash
git add .
git commit -m "feat: visualize interactive dependency graph and inspector"
```
