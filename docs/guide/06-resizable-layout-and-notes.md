---
title: 06 · 可拖拽无障碍工作台、延迟挂载视图与本地学习笔记
description: 用 Pointer Capture 与 ResizeObserver 实现三栏可拖拽工作台，掌握 WAI-ARIA 键盘导航与 v-if/v-show 延迟保活技巧，并实现支持跨标签页同步的 localStorage 学习笔记。
---

# 06 · 可拖拽无障碍工作台、延迟挂载视图与本地学习笔记

这一章我们把工作台从“能用”打磨到“像桌面 IDE 一样顺手”：
1. 把工作台升级为**左（文件树）— 中（Code / Dependency Graph / Notes 视图切换）— 右（依赖检查器预留栏）**三栏布局，中间两条分隔线都能鼠标拖拽 + 键盘微调；
2. 学会一个高频性能优化模式：**`defineAsyncComponent` + `v-if` + `v-show` 首次懒加载并保活**；
3. 实现基于 `localStorage`、带命名空间版本隔离且支持**多标签页实时同步**的 `LearningNotes.vue`。

---

## Step 1：可拖拽三栏布局的正确打开方式

很多新手让 AI 写拖拽分栏，AI 会直接用 `element.style.width = ...` 去硬改 DOM 宽度，结果窗口一缩放、或者换个项目，布局就彻底错位甚至把中间代码区挤成一条缝。

**VuCode 采用的现代方案是：CSS Grid + CSS 变量 + `ResizeObserver` + Pointer Capture。**

先看 `ProjectWorkspace.vue` 的 CSS Grid 定义：

```css
.workspace {
  --workspace-divider-width: var(--space-3);
  --files-pane-default: 208px;
  --dependencies-pane-default: 216px;
  display: grid;
  grid-template-columns:
    var(--files-pane-width, var(--files-pane-default))
    var(--workspace-divider-width)
    minmax(0, 1fr)
    var(--workspace-divider-width)
    var(--dependencies-pane-width, var(--dependencies-pane-default));
}
```

看它有多干净：
- 只要 Composable `useWorkspaceResize` 计算出两个数字，通过 `:style="paneStyles"` 输出 `--files-pane-width` 和 `--dependencies-pane-width` 两个 CSS 变量，Grid 自动完成三栏重排；
- 中间主编辑区永远是 `minmax(0, 1fr)`，并且算出 `sideBudget = Math.max(2 * MIN_PANE_WIDTH, availableWidth - MIN_EDITOR_WIDTH)`，无论用户怎么拖，**左右两栏都绝不可能把中间编辑区挤到小于 `320px`**！
- 把用户拖好的 `paneWidths` 提升到 `App.vue` 持有，通过 `defineModel<Partial<PaneWidths>>('paneWidths')` 双向传给 `ProjectWorkspace`——这样**切换新项目时，你调好的分栏宽度依然保留！**

### 必须补上的两个工程细节

1. **为什么拖拽要用 `PointerEvent` + `setPointerCapture` 而不是 `mousedown`/`mousemove`？**
   - `PointerEvent` 一套代码同时兼容鼠标、触控板和触摸屏；
   - 拖拽时监听 `pointermove`、`pointerup`、`pointercancel`、`lostpointercapture` 和 `blur`（防止拖到浏览器窗口外面松手后卡死在拖拽态），并在 `onBeforeUnmount` 全部移除；
   - 拖拽期间给 `.workspace` 加上 `is-resizing` 类（`user-select: none; cursor: col-resize`），避免拖动时把旁边代码选中成一片蓝色。

2. **顺手做好无障碍键盘支持（WAI-ARIA）**：
   - 分隔条加上 `role="separator"`、`tabindex="0"`、`aria-valuenow` / `aria-valuemin` / `aria-valuemax`，按下键盘 `ArrowLeft` / `ArrowRight` / `Home` / `End` 即可微调宽度；
   - 顶部视图切换按钮（Code / Dependency Graph / Notes）加上 `role="tablist"` / `role="tab"` / `aria-selected`，支持方向键切换焦点。

---

## Step 2：视图切换的性能巧思：`v-if` + `v-show` 组合拳

工作台中间有三个视图页：`Code`、`Dependency Graph`（第 8 章实现）、`Notes`。切换视图时，直接全用 `v-if` 还是全用 `v-show`？

| 方案 | 问题 |
| :--- | :--- |
| 只用 `v-if` | 每次从依赖图切回代码再切回依赖图，图组件被销毁重建，用户刚缩放拖好的视角全丢了 |
| 只用 `v-show` | 用户打开网页第一秒根本没点依赖图，却被迫下载并初始化重量级 `@vue-flow/core` |
| **`v-if="opened"` + 外层 `v-show`** | **首次点击该标签才按需加载并挂载；一旦挂载后切换标签只隐藏不销毁，状态完整保留！** |

写法极其简洁：

```ts
const activeView = ref<'code' | 'graph' | 'notes'>('code')
const graphOpened = ref(false)
const notesOpened = ref(false)

function showView(view: View) {
  activeView.value = view
  if (view === 'graph') graphOpened.value = true
  if (view === 'notes') notesOpened.value = true
}
```

```vue
<section v-show="activeView === 'notes'" role="tabpanel">
  <LearningNotes v-if="notesOpened" :is-example="isExample" :path="selectedPath" />
</section>
```

---

## Step 3：本地学习笔记（`LearningNotes.vue`）的四个工程细节

很多新手用 `localStorage` 就是一行 `localStorage.setItem(path, text)`，但在真实产品里这会引发四个问题：

1. **命名冲突与版本演进**：如果直接拿 `src/main.ts` 当 key，不同项目里的 `src/main.ts` 笔记会互相覆盖！
   - **解法**：使用带版本号和命名空间的键：`vucode:note:v1:` + `JSON.stringify([namespace, props.path])`。
   - 示例项目用 `'example'`；本地导入项目让用户填一个自定义 `Note collection ID`（如 `my-blog`），组成 `'local:my-blog'`（因为浏览器出于隐私安全不会告诉网页真实磁盘路径）。
2. **存储异常兜底**：在浏览器无痕模式或存储空间满时，`localStorage.setItem` / `getItem` 会直接抛异常！每次调用都必须包在 `try / catch` 里并展示友好报错。
3. **删除空笔记**：把文本框内容删空时，应该调用 `localStorage.removeItem(key)` 而不是存一个空字符串占地方。
4. **跨标签页实时同步**：用户如果开了两个 VuCode 浏览器标签页，在 A 标签修改了某文件的笔记，通过监听浏览器原生的 `window.addEventListener('storage', syncNote)`，B 标签页里同一文件的笔记会**瞬间自动刷新**！

---

## Step 4：给 AI 下达「约束型任务单」

```text
请帮我实现可拖拽三栏布局、工作台视图切换和本地学习笔记：

## 1. 新建 src/composables/useWorkspaceResize.ts
- 签名：`useWorkspaceResize(workspace: Readonly<Ref<HTMLElement | null>>, savedWidths: Ref<Partial<PaneWidths>>)`
- 常量：`MIN_PANE_WIDTH = 160`、`MIN_EDITOR_WIDTH = 320`、`KEYBOARD_STEP = 16`
- `onMounted` 中用 `getComputedStyle` 读取默认列宽，并用 `ResizeObserver` 监听容器实际宽度变化
- 导出 `drag`、`widths`、`maxWidths`、`paneStyles`（输出 `--files-pane-width` 与 `--dependencies-pane-width`）、`startDrag`、`resizeWithKeyboard`
- 拖拽使用 Pointer Events + `setPointerCapture`，并监听 `pointermove`、`pointerup`、`pointercancel`、`lostpointercapture`、`blur`；`onBeforeUnmount` 必须断开 observer 并清理所有事件监听

## 2. 新建 src/components/LearningNotes.vue
- Props：`{ isExample: boolean; path: string | null }`
- 键名格式：`'vucode:note:v1:' + JSON.stringify([namespace, props.path])`（示例为 `'example'`，本地项目需输入 collection ID 组成 `'local:' + collection`）
- 所有 `localStorage` 读写都用 `try/catch` 兜底，内容为空时 `removeItem`
- 监听 `window` 的 `storage` 事件实现多标签页同步，并在 `onUnmounted` 移除监听
- 提供“删除当前笔记”与“清空全部 VuCode 笔记（仅删除 `vucode:note:v1:` 前缀项，带 confirm 确认）”按钮

## 3. 更新 src/components/ProjectWorkspace.vue 与 src/App.vue
- `App.vue` 持有 `paneWidths` 并通过 `v-model:pane-widths` 传给 `ProjectWorkspace`
- `ProjectWorkspace` 使用 `useTemplateRef<HTMLElement>('workspace')` 接入 `useWorkspaceResize`，采用 CSS Grid 三栏布局与两条无障碍分隔条
- 中间主区增加 `Code` / `Dependency Graph` / `Notes` 三个 WAI-ARIA `tablist` 切换按钮，采用 `v-if="opened"` + `v-show` 懒挂载保活模式（Dependency Graph 和右侧 DependencyInspector 先放占位区域，第 8 章接入）
```

---

## Step 5：AI 代码审查排雷（Checklist）

- [ ] **检查内存泄漏**：打开 `useWorkspaceResize.ts` 和 `LearningNotes.vue`，逐一核对每一个 `addEventListener` 和 `new ResizeObserver` 是否都在 `onBeforeUnmount` / `onUnmounted` 里配对清理了。
- [ ] **检查“清空全部笔记”**：确认 AI 没有写 `localStorage.clear()`（那会把同域名下其他页面的存储一锅端！必须只删 `key.startsWith('vucode:note:v1:')` 的项）。
- [ ] **检查窄屏响应式**：把浏览器窗口拉窄到 `< 900px` 和 `< 768px`，确认媒体查询下分隔条隐藏、工作台自动降级成舒适的上下/双栏布局，不会出现横向滚动条灾难。
- [ ] **检查 Vue 3.5 `useTemplateRef`**：确认模板上的 `ref="workspace"` 和脚本里的 `useTemplateRef<HTMLElement>('workspace')` 名字完全一致。

---

## Step 6：本章验收与提交

1. 执行 `pnpm type-check` 和 `pnpm test` 全部通过；
2. 鼠标拖动左右分隔条、再用 `Tab` 键聚焦分隔条按左右方向键调整宽度，切换项目后确认宽度保持不变；
3. 切到 Notes 写一段笔记 → 刷新页面确认笔记仍在 → 复制 URL 在第二个标签页打开修改笔记，回到第一个标签页确认已实时同步；
4. 提交里程碑：

```bash
git add .
git commit -m "feat: add resizable accessible workspace panes and local learning notes"
```
