---
title: 系统架构与数据流
description: VuCode 的模块依赖分层、项目导入与依赖分析管线，以及文件选中状态流转全景图。
---

# 系统架构与数据流

VuCode 的核心设计原则可以概括为三句话：

1. **工作台持有视图状态**（标签顺序、当前视图页、分栏宽度）。
2. **Vue Router 持有当前选中文件路径**（URL Query `?file=...` 作为单一事实源）。
3. **导入、编辑、分析共享同一份内存中的 `SourceProject`**，学习笔记则按命名空间存储在浏览器 `localStorage` 中。

---

## 1. 模块依赖分层

```mermaid
flowchart LR
  Main[main.ts] --> Router[Vue Router]
  Router --> App[App.vue]
  App --> Workspace[ProjectWorkspace.vue]
  App --> Import[useProjectImport & useFileSearch]
  Import --> Loaders[Fixture / Folder / ZIP Loaders]
  Workspace --> Views[Tree / Editor / Graph / Inspector / Notes]
  Workspace --> Worker[Dependency Analysis Worker]
  Worker --> Analyzer[importParser & pathResolver]
  Loaders --> Model[types/project.ts]
  Analyzer --> Model
  Views --> Model
```

### 目录职责速查

| 目录 | 依赖约束 | 代表文件 |
| :--- | :--- | :--- |
| `src/types/` | 零外部依赖 | `project.ts` |
| `src/utils/` | 纯函数，不依赖 Vue / DOM | `pathResolver.ts`、`dependencyLayers.ts`、`graphAdapter.ts`、`fileExtensions.ts`、`fileIcons.ts` |
| `src/services/` | 领域服务，不依赖 Vue 组件 | `fixtureLoader.ts`、`folderProjectLoader.ts`、`zipProjectLoader.ts`、`syntaxHighlighter.ts`、`importParser.ts`、`dependencyAnalyzer.ts`、`analysisExporter.ts` |
| `src/workers/` | Web Worker 入口 | `dependencyAnalysis.ts` |
| `src/composables/` | Vue 响应式状态与副作用 | `useProjectImport.ts`、`useWorkspace.ts`、`useFileSearch.ts`、`useWorkspaceResize.ts` |
| `src/components/` | SFC 视图与交互组件 | `ProjectWorkspace.vue`、`FileList.vue`、`CodeViewer.vue`、`DependencyGraph.vue`、`DependencyInspector.vue`、`LearningNotes.vue` |

---

## 2. 项目导入与静态分析管线

```mermaid
flowchart LR
  Input[本地目录或 ZIP 压缩包] --> Reader[过滤与读取支持的文本文件]
  Fixture[内置示例 fixtures] --> Import[useProjectImport 状态调度]
  Reader --> Import
  Import --> Source[内存中的 SourceProject]
  Source --> Explorer[文件树与代码查看器]
  Source --> Worker[Web Worker 静态分析]
  Worker --> Result[nodes / edges / diagnostics]
  Result --> Graph[依赖图与依赖检查器]
  Result --> Export[隐私安全 JSON 导出]
```

---

## 3. 文件选中与多面板联动

```mermaid
flowchart LR
  Events[文件树 / 标签页 / 依赖图 / 检查器] --> Open[openFile]
  Open --> Router[Router ?file=path]
  History[浏览器前进 / 后退] --> Router
  Router --> Selected[selectedPath computed]
  Selected --> Code[CodeViewer]
  Selected --> Dependencies[DependencyGraph 与 DependencyInspector]
  Selected --> Notes[LearningNotes 本地笔记]
```
