---
title: 03 · 递归文件树与文件图标系统
description: 用可辨识联合类型设计树形结构，编写零 Vue 依赖的纯函数路径转树算法，实现递归 Vue 组件并接入离线文件图标包。
---

# 03 · 递归文件树与文件图标系统

目前左侧还是一长串平铺路径（`src/components/CounterCard.vue`、`src/utils/format.ts`），文件一多就眼花缭乱。

这一章我们要把它升级成像 VS Code 一样的**可折叠递归文件树 + 文件类型图标**，并且做到一个极其优雅的效果：**把平铺列表换成树形导航时，`CodeViewer.vue` 一行代码都不用改！** 这就是前两章坚持“松耦合接口”的回报。

---

## Step 1：先用“可辨识联合类型”把树的数据结构定死

新手和 AI 建模目录树时，最常写出这种偷懒类型：

```ts
// ❌ 糟糕的建模：文件和目录混在一起，到处都是可选字段
interface TreeNode {
  name: string
  path: string
  isDir: boolean
  children?: TreeNode[] // 每次都要猜：是目录但 children 可能是 undefined 吗？
}
```

更好的 TypeScript 写法是**可辨识联合类型（Discriminated Union）**——在 `src/types/project.ts` 中追加：

```ts
export interface FileNode {
  kind: 'file'
  name: string
  path: string
}

export interface DirectoryNode {
  kind: 'directory'
  name: string
  path: string
  children: FileTreeNode[]
}

export type FileTreeNode = FileNode | DirectoryNode
```

**它的威力在哪里？** 只要你写 `if (node.kind === 'directory')`，TypeScript 编译器就 100% 确定它一定有 `children: FileTreeNode[]`；在 `else` 分支里，它 100% 确定这是个文件节点、不可能误访问 `children`。靠类型系统就能把一类低级 Bug 彻底堵死。

---

## Step 2：算法与界面分离——先写纯函数 `buildFileTree`

把扁平路径数组转成嵌套树，是一个纯数据转换问题，**跟 Vue 没有任何关系**：

```mermaid
flowchart LR
  Input["SourceFile[]<br/>src/App.vue<br/>src/utils/format.ts<br/>README.md"] --> Builder["buildFileTree()"]
  Builder --> Output["FileTreeNode[]<br/>📁 src/<br/>  📁 utils/ → format.ts<br/>  📄 App.vue<br/>📄 README.md"]
```

排序规则也要事先定死，不能让 AI 随便排：
1. 同一层级里，**目录永远排在文件前面**；
2. 同为目录或同为文件时，按 `name.localeCompare` 字母排序；
3. 所有子目录递归执行相同排序。

---

## Step 3：想清楚一个核心设计——“目录折叠状态”该存哪？

这是最容易把新手绕晕的问题：**点开或收起一个文件夹，这个“收起状态”应该存在 `DirectoryNode` 对象里，还是单独存？**

答案：**绝对不能存在 `DirectoryNode` 里！**
- 因为用户每次输入搜索词，`filteredFiles` 都会变，`tree = computed(() => buildFileTree(props.files))` 就会重新构造一棵新树。如果展开/折叠状态绑在树节点上，一搜索就会全部丢光。
- **正确做法**（也是 VuCode 真实采用的方案）：在容器组件 `FileList.vue` 里维护一个独立的响应式集合：
  ```ts
  const collapsedPaths = reactive(new Set<string>())

  function toggleDirectory(path: string) {
    if (!collapsedPaths.delete(path)) collapsedPaths.add(path)
  }
  ```
- 子组件 `FileTreeNode.vue` 通过计算属性判断自己当前是否展开：
  ```ts
  const isExpanded = computed(() => props.searching || !props.collapsedPaths.has(props.node.path))
  ```
  看这行代码有多优雅：**平时看 `collapsedPaths` 决定展开与否；一旦用户在搜索（`searching === true`），所有命中目录自动全部展开**，搜索清空后又能恢复用户原本的折叠记忆！

---

## Step 4：安装离线图标库（拒绝网络闪烁）

我们用 `@lucide/vue` 画箭头和文件夹图标，用 `@iconify/vue` + `@iconify-icons/vscode-icons` 画各语言文件图标：

```bash
pnpm add @lucide/vue @iconify/vue
pnpm add -D @iconify-icons/vscode-icons
```

为什么装离线包 `@iconify-icons/vscode-icons` 而不是让 Iconify 运行时去请求公网 API？
1. VuCode 是本地优先工具，断网也能正常显示所有图标；
2. 打包工具只会把你实际 `import` 的那十几个图标打进产物，体积小、零网络延迟、零布局抖动。

---

## Step 5：给 AI 下达「约束型任务单」

```text
请帮我实现递归文件树与文件图标系统，严格遵守以下接口和分层：

## 1. 新建 src/services/fileTreeBuilder.ts
- 签名：`export function buildFileTree(files: SourceFile[]): FileTreeNode[]`
- 纯 TypeScript，禁止引入 Vue
- 按 `/` 切分路径，合并同名中间目录，递归排序（目录在前、文件在后，同类型按 name.localeCompare 排序）

## 2. 新建 tests/fileTreeBuilder.test.ts
- 用 Vitest 测试：根级文件、多层嵌套目录合并、目录优先排序、空数组

## 3. 新建 src/utils/fileIcons.ts 与 src/components/FileIcon.vue
- 从 `@iconify-icons/vscode-icons` 按需导入常用图标（vue、typescript、javascript、json、css、html、markdown、默认文件）
- `FileIcon.vue` 接收 `path: string`，渲染对应图标

## 4. 新建 src/components/FileTreeNode.vue 与更新 src/components/FileList.vue
- `FileList.vue`：
  - Props：`{ files: SourceFile[]; selectedPath: string | null; searching: boolean }`
  - Emits：`{ select: [path: string] }`
  - 用 `computed(() => buildFileTree(props.files))` 生成树
  - 用 `reactive(new Set<string>())` 维护 `collapsedPaths`，严禁把折叠状态写进树节点对象
- `FileTreeNode.vue`：
  - 接收 `collapsedPaths: ReadonlySet<string>`（只读！禁止子组件直接 mutate）
  - 目录节点递归渲染 `<FileTreeNode>` 自身，用 `v-show="isExpanded"` 控制子树显示，通过嵌套 `<ul>` 的左侧 padding 和竖线实现视觉缩进
  - 点击目录触发 `toggle` 事件，点击文件触发 `select` 事件
  - 为目录按钮加 `:aria-expanded="isExpanded"`，为当前选中文件加 `:aria-current`

不要修改 CodeViewer.vue。
```

---

## Step 6：读懂递归组件的关键技巧

检查 AI 写出的 `src/components/FileTreeNode.vue`，重点看三个地方：

1. **Vue `<script setup>` 如何递归调用自身？**
   在 Vue 3.2+ 中，单文件组件会自动根据文件名 `FileTreeNode.vue` 推断组件名，所以在 `<template>` 里直接写 `<FileTreeNode ... />` 就能递归调用自己，不需要再额外写一个 `<script>` 块声明 `name`。
   > **细节提醒**：因为接口也叫 `FileTreeNode`，在 `<script setup>` 顶部导入类型时要起个别名避免重名冲突：
   > `import type { FileTreeNode as TreeNode } from '../types/project'`

2. **递归事件的“接力传递”**：
   深层目录里的文件被点击时，`@select` 不会自动跨越多层组件到达 `FileList.vue`，每一层递归节点都必须显式转发：
   ```vue
   <FileTreeNode
     v-for="child in node.children"
     :key="child.path"
     ...
     @select="emit('select', $event)"
     @toggle="emit('toggle', $event)"
   />
   ```

3. **只读接口防越界**：
   `FileList.vue` 里是可变的 `Set<string>`，但传给 `FileTreeNode.vue` 时 Props 类型故意写成 `ReadonlySet<string>`——这样子组件在 TypeScript 编译期就**无法偷偷调用 `.add()` 或 `.delete()`**，只能通过 `emit('toggle', path)` 通知父组件去改，单向数据流铁板一块。

---

## Step 7：AI 代码审查排雷（Checklist）

- [ ] `FileTreeNode.vue` 的 `<script>` 里有没有直接调用 `props.collapsedPaths.add(...)`？（必须是 `ReadonlySet` + `emit('toggle')`）
- [ ] 搜索状态下（`searching === true`），点击目录会不会把展开的搜索结果意外折叠掉？（`toggleDirectory` 中应在 `searching` 时忽略手动折叠）
- [ ] 文件树节点有没有给 `node-name` 加 `min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;`？（否则超长文件名会把整个左侧栏撑爆）
- [ ] `CodeViewer.vue` 是否确实零改动？用 `git diff --stat` 确认。

---

## Step 8：本章验收与提交

```bash
pnpm type-check
pnpm test
```

确认 `tests/fileTreeBuilder.test.ts` 全绿，在浏览器测试：展开/折叠多级目录、搜索时自动展开、清空搜索后恢复折叠状态、文件图标清晰展示。提交里程碑：

```bash
git add .
git commit -m "feat: implement recursive file tree navigation and file icons"
```
