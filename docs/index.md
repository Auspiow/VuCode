---
layout: home

hero:
  name: VuCode Guidebook
  text: Learn Vue by Building Something Real with AI
  tagline: 通过构建一个浏览器端源码与依赖关系探索工具，系统掌握 Vue 3、TypeScript、Vite 与现代前端架构。
  actions:
    - theme: brand
      text: 开始阅读指南
      link: /guide/
    - theme: alt
      text: 查看系统架构
      link: /reference/architecture
    - theme: alt
      text: 架构决策 (ADR)
      link: /reference/design-decisions

features:
  - title: 零跳转、从零打造真实应用
    details: 不要求先啃完官网文档，每个概念都在需要它的那一刻当场讲透——从空目录一路做到 AST 静态依赖分析、Web Worker 与交互式依赖图。
  - title: 学会控制 AI，而不是盲目复制
    details: 每章遵循“人定契约 → 下达约束型 Prompt → 精读关键代码 → 反模式排雷 → 工具验收”五步法，既释放 AI 生产力，又牢牢掌握架构方向盘。
  - title: 构建对前端工程的全局掌控
    details: 通过五层单向目录分层、URL 单一事实源、防 ZIP 炸弹护栏与 Vitest 守护网，建立可迁移到任何中大型前端项目的工程直觉。
  - title: 自举式学习体验
    details: VuCode 本身支持本地项目导入——做完后直接把 VuCode 仓库拖进 VuCode 里，用依赖图反过来检验你亲手搭出的五层架构。
---

## 阅读路线一览

| 阶段 | 章节 | 你将掌握的核心主题 |
| :--- | :--- | :--- |
| **准备** | [00 · 导读与控 AI 工作法](/guide/) | 五层目录架构、控 AI 五步工作法、开发环境准备 |
| **基础骨架** | [01 · 从零初始化项目与数据契约先行](/guide/01-bootstrap-and-fixtures) | 从零建仓、启动链、`SourceProject` 契约、Vite `import.meta.glob` |
| **基础骨架** | [02 · 响应式搜索、代码高亮与设计变量](/guide/02-reactive-viewer-and-shiki) | 最小状态与 `computed`、Design Tokens、Shiki 无 XSS 渲染与竞态取消 |
| **基础骨架** | [03 · 递归文件树与文件图标系统](/guide/03-recursive-file-tree) | 可辨识联合类型、纯函数路径转树、递归 SFC 与离线图标包 |
| **状态与交互** | [04 · 多标签工作台、状态所有权与 URL 同步](/guide/04-workspace-and-url-state) | 状态归属划分、Composable vs Pinia、`?file=` 单一事实源与 `:key` 重置 |
| **状态与交互** | [05 · 本地文件夹与 ZIP 导入及可取消异步](/guide/05-project-import-and-async) | 敏感文件与防 ZIP 炸弹护栏、动态分包、`shallowRef` 与 `AbortController` |
| **状态与交互** | [06 · 可拖拽无障碍工作台与本地学习笔记](/guide/06-resizable-layout-and-notes) | Pointer Capture + ResizeObserver 分栏、`v-if/v-show` 保活、跨标签笔记同步 |
| **分析与可视化** | [07 · 基于 AST 的静态依赖分析与 Web Worker](/guide/07-static-dependency-analysis) | TS / Vue SFC AST 解析、路径解析器、6 行代码接入 Module Worker |
| **分析与可视化** | [08 · 分层拓扑布局、Vue Flow 与检查器](/guide/08-dependency-graph-and-inspector) | 适配器模式、Tarjan 强连通分量与环路标红、Vue Flow 与三栏联动 |
| **质量与发布** | [09 · 测试守护、安全导出与 GitHub Pages 发布](/guide/09-testing-export-and-release) | Vitest 测试网、隐私安全 JSON 导出、GitHub Actions 自动发布 |
