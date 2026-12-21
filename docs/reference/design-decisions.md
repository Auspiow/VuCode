---
title: 关键架构决策记录 (ADR)
description: 记录 VuCode 在开发过程中的核心技术取舍与背后原因，帮助读者理解“为什么这么写”。
---

# 关键架构决策记录 (ADR)

教科书往往只展示“最终正确代码”，但真实工程能力来自理解**权衡与取舍**。下面记录了 VuCode 演进中最关键的 6 个架构决策。

---

## ADR-01：工作台状态采用 Composable + Vue Router，而非全量 Pinia

- **背景**：项目脚手架阶段安装了 `pinia` 并在 `src/main.ts` 中注册，但实际业务中每个项目的工作台是一套随项目切换整体重置的局部状态，而“当前选中文件”需要跟浏览器历史记录同步。
- **决策**：
  - 选中文件交由 Vue Router Query（`?file=...`）管理，作为单一事实源。
  - 标签页、导入任务、搜索过滤、拖拽分栏分别由 `useWorkspace`、`useProjectImport`、`useFileSearch`、`useWorkspaceResize` 管理。
  - 切换项目时通过递增 `:key="workspaceKey"` 彻底重建 `ProjectWorkspace` 实例。
- **取舍**：省去了手动清理全局 Store 残留状态的负担，结构更贴合组件生命周期；如果未来扩展出多路由页面共享复杂项目状态，再平滑迁移到 Pinia Setup Store。

---

## ADR-02：用 `shallowRef` 存储 `SourceProject` 与 `AnalysisResult`

- **背景**：本地导入的真实项目可能包含数百个文件和数万行代码字符串；分析结果也包含大量节点和边对象。
- **决策**：在 `useProjectImport.ts` 中使用 `shallowRef<SourceProject | null>(null)`，在 `ProjectWorkspace.vue` 中使用 `shallowRef<AnalysisResult>()`。
- **取舍**：避免 Vue 递归为海量只读源码对象创建深层 `Proxy`；代价是更新数据时必须整体替换 `.value` 引用（而这正好契合不可变数据流）。

---

## ADR-03：使用 AST 编译器（TypeScript + `vue/compiler-sfc`）而非正则解析依赖

- **背景**：前端依赖分析最容易用正则表达式快速糊一个原型，但正则面对多行注释、字符串模板、`import { type A, B }`、双 `<script>` 块的 `.vue` 文件极易误报或漏报。
- **决策**：在 `src/services/importParser.ts` 中直接复用 `typescript` 的 `ts.createSourceFile` 和 `vue/compiler-sfc` 的 `parse`。
- **取舍**：虽然增加了分析器产物体积，但由于运行在独立的 Web Worker 且按需加载，主线程首屏零阻塞，换来了准确区分 `runtime`、`type`、`re-export` 的可靠解析能力。

---

## ADR-04：将静态依赖分析放进 Web Worker

- **背景**：对大项目执行 AST 解析和路径解析属于 CPU 密集型同步计算，若跑在主线程会阻塞点击、滚动和输入。
- **决策**：通过 `src/workers/dependencyAnalysis.ts` 包装纯函数 `analyzeDependencies`，在 `ProjectWorkspace` 挂载时启动并在完成或卸载时 `terminate()`。
- **取舍**：多了一次 `postMessage` 序列化开销，但换来主线程始终流畅；也倒逼分析层保持零 DOM / 零 Vue 的纯净设计。

---

## ADR-05：重型能力全部按需加载（ZIP 解析器 & Vue Flow 依赖图）

- **背景**：大多数首次访问者先看内置示例和代码高亮，未必立刻导入 ZIP 或打开依赖图。
- **决策**：
  - `zipProjectLoader.ts` 通过 `await import(...)` 动态加载 `@zip.js/zip.js`。
  - `DependencyGraph.vue` 通过 `defineAsyncComponent(() => import('./DependencyGraph.vue'))` 配合 `v-if="graphOpened"` + `v-show` 实现首次打开才加载、之后切标签保活。
- **取舍**：显著减小首屏 JS 体积，同时保证切回依赖图时不丢失用户的平移与缩放视角。

---

## ADR-06：导出 JSON 仅包含拓扑元数据，绝不包含源码正文

- **背景**：VuCode 主打本地优先与隐私安全，用户导入的可能是公司私有仓库。
- **决策**：`src/services/analysisExporter.ts` 只序列化 `{ schemaVersion: 1, nodes, edges, diagnostics }`，并在导出前通过原生 `<dialog>` 明示导出内容范围。
- **取舍**：即使导出的分析报告被分享或提交给外部工具，也不会意外泄露源代码内容。
