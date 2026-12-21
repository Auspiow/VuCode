---
title: 04 · 多标签工作台、状态所有权与 URL 同步
description: 彻底搞懂前端状态该归谁管，用 Vue Router Query 做选中文件的单一事实源，编写 useWorkspace 与 FileTabs，并用 :key 优雅重置工作台。
---

# 04 · 多标签工作台、状态所有权与 URL 同步

随着功能越来越多，我们马上会面临前端开发里最容易失控的问题：**状态管理混乱**。

想一想 VuCode 里马上要出现的交互：
- 左侧文件树能打开文件；
- 顶部多标签页（`FileTabs`）能切换、关闭文件；
- 第 8 章的依赖图和右侧检查器也能点击跳转到文件；
- 用户刷新页面、或者按浏览器的「后退 / 前进」按钮，希望能回到刚看过的上一个文件！

如果每个组件都各存一个 `currentFile`，或者把所有变量胡乱塞进全局 Store，项目很快就会变成“点了这里那里没变”的灾难。

这一章我们学会一个决定代码上限的架构能力：**清晰划分状态所有权（State Ownership）**。

---

## Step 1：先画一张“状态归属表”，再决定工具

在写代码前，先给每一份状态找好唯一的“主人”：

| 状态 | 唯一主人 | 为什么归它管？ |
| :--- | :--- | :--- |
| 当前选中的文件路径 | **URL Query (`?file=src/main.ts`)** | 浏览器自带历史栈（前进/后退），刷新不丢失，还能把链接发给别人直达该文件 |
| 当前打开的标签页列表 | **`useWorkspace` (`openedPaths`)** | 属于当前项目的工作台会话，换项目时应该整体清空 |
| 搜索词与扩展名筛选 | **`useFileSearch`** | 属于工具栏临时过滤条件，与当前打开哪个标签页无关 |
| 当前加载的项目对象 | **`App.vue` / `useProjectImport`** | 位于顶层，下发给整个工作台 |

### 顺便回答一个高频疑问：为什么这里不用 Pinia？

很多教程一讲到“多个组件共享数据”，就条件反射地让你建一个全局 Pinia Store。但请冷静思考：
- VuCode 的工作台状态是**绑定在某个项目实例上的**——每次切换新项目，标签页、打开历史、依赖分析结果全都要彻底归零。
- 如果放进全局单例的 Pinia Store，你每次切项目都得小心翼翼地写一个 `resetStore()`，漏重置一个字段就是隐蔽 Bug。
- 而把它们装在 `ProjectWorkspace.vue` 内部的 `useWorkspace(props.project)` Composable 里，并在 `App.vue` 渲染工作台时加上 `:key="workspaceKey"`——**切换项目时 `workspaceKey++`，Vue 自动销毁旧工作台并挂载一个 100% 干净的新实例，零残留状态！**

::: tip 架构直觉
- **跨多页面长期存活的全局状态**（如登录用户、全局购物车）→ 优先用 Pinia；
- **绑定某个项目/容器生命周期的局部状态** → 优先用 Composable + `:key` 重置；
- **需要分享或跟随浏览器前进/后退的状态** → 交给 Vue Router URL！
:::

---

## Step 2：理解“URL 单一事实源”的流转机制

```mermaid
flowchart LR
  Click[文件树 / 标签页 / 依赖图 / 检查器] --> Open["openFile(path)"]
  Open --> Router["router.push({ query: { file: path } })"]
  History[浏览器后退 / 前进 / 刷新] --> Router
  Router --> Selected["selectedPath = computed(() => route.query.file ...)"]
  Selected --> Watch["watch 自动把 path 加入 openedPaths"]
  Selected --> Views[CodeViewer / FileTabs / FileList 同步高亮]
```

看懂上面这张图就懂了核心秘诀：**永远不要同时写 `const selectedPath = ref('')` 又去同步 `route.query.file`！**

把 `selectedPath` 写成直接从 `route.query.file` 算出来的 `computed`：
- 想切换文件？不要改任何本地变量，直接调 `router.push({ query: { ...route.query, file: path } })`；
- URL 一变，`route.query.file` 响应式变化，`selectedPath` 和 `selectedFile` 自动跟着变，所有界面自动同步。

### 两个新手绝对想不到的边界坑（提前堵死）

1. **边界坑 1：关掉最后一个标签页后，为什么又自动弹回入口文件了？**
   - 如果规定“URL 里没有 `file` 参数时默认打开 `entryPath`”，那用户把最后一个标签关掉时，如果直接删除 `file` 参数，工作台会立刻又把 `src/main.ts` 打开——用户永远关不掉！
   - **VuCode 的巧妙解法**：用空字符串 `?file=`（`route.query.file === ''`）专门表示“用户手动关闭了所有标签页”，此时 `selectedPath` 返回 `null`；只有 `file` 参数根本不存在或指向无效路径时，才回退到 `entryPath`！

2. **边界坑 2：`router.push` 和 `router.replace` 什么时候用哪个？**
   - **打开新文件**：用 `router.push` —— 在浏览器历史里记一笔，用户按“后退”能回到上一个看的文件。
   - **关闭当前标签页 / 切换项目清理旧 `?file=`**：用 `router.replace` —— 替换当前历史记录，避免用户按“后退”时退回一个刚刚关掉的标签或旧项目里不存在的文件。

---

## Step 3：给 AI 下达「约束型任务单」

```text
请帮我实现基于 URL 单一事实源的多标签工作台，严格遵守以下架构设计：

## 1. 新建 src/composables/useWorkspace.ts
- 签名：`export function useWorkspace(project: SourceProject)`
- 内部用 `new Map(project.files.map((f) => [f.path, f]))` 建立 O(1) 路径索引
- `entryPath`：优先取存在的 `project.entry`，否则取 `project.files[0]?.path ?? null`
- **铁律**：`selectedPath` 必须是 `computed`，直接从 `useRoute().query.file` 派生（严禁声明独立 ref 再双向 watch）：
  - `route.query.file === ''` 时返回 `null`（代表全部标签已关闭）
  - 是有效文件路径时返回该路径
  - 否则回退到 `entryPath`
- `openedPaths = ref<string[]>([])`，通过 `watch(selectedPath, ..., { immediate: true })` 自动把非空 `selectedPath` 加入 `openedPaths`（保持打开顺序，不重复加入）
- `openFile(path)`：验证路径存在且不同于当前选中后，调用 `router.push` 更新 `query.file`
- `closeFile(path)`：若关闭的是当前选中标签，优先切到右侧相邻标签，再左侧，都没有则传 `''`，用 `await router.replace` 切换后再从 `openedPaths` 移除

## 2. 新建 src/components/FileTabs.vue
- Props：`{ files: SourceFile[]; selectedPath: string | null }`
- Emits：`{ select: [path: string]; close: [path: string] }`
- 每个标签显示图标（复用 FileIcon）、文件名与关闭按钮（关闭按钮点击要阻止冒泡 `@click.stop`，避免触发 select）
- 只使用 `src/assets/styles/tokens.css` 变量

## 3. 新建 src/components/ProjectWorkspace.vue 并更新 src/App.vue
- 将文件树与代码阅读器收拢进 `ProjectWorkspace.vue`，在内部调用 `useWorkspace(props.project)`
- `App.vue` 维护 `workspaceKey`，通过 `<ProjectWorkspace v-if="project" :key="workspaceKey" ... />` 渲染
```

---

## Step 4：精读 `useWorkspace.ts` 的核心实现

AI 交付后，对照这 40 行核心代码逐行核对，确保你真正看懂每一个细节：

```ts
export function useWorkspace(project: SourceProject) {
  const route = useRoute()
  const router = useRouter()
  const filesByPath = new Map(project.files.map((file) => [file.path, file]))
  const entryPath =
    (project.entry && filesByPath.has(project.entry) ? project.entry : project.files[0]?.path) ??
    null

  const openedPaths = ref<string[]>([])
  const selectedPath = computed(() => {
    const path = route.query.file
    if (path === '') return null
    if (typeof path === 'string' && filesByPath.has(path)) return path
    return entryPath
  })
  const selectedFile = computed(() =>
    selectedPath.value === null ? undefined : filesByPath.get(selectedPath.value),
  )

  watch(
    selectedPath,
    (path) => {
      if (path !== null && !openedPaths.value.includes(path)) {
        openedPaths.value.push(path)
      }
    },
    { immediate: true },
  )

  const openedFiles = computed(() =>
    openedPaths.value
      .map((path) => filesByPath.get(path))
      .filter((file): file is SourceFile => file !== undefined),
  )

  function openFile(path: string) {
    if (!filesByPath.has(path) || path === selectedPath.value) return
    void router.push({ query: { ...route.query, file: path }, hash: route.hash })
  }

  async function closeFile(path: string) {
    const index = openedPaths.value.indexOf(path)
    if (index === -1) return

    if (selectedPath.value === path) {
      const nextPath = openedPaths.value[index + 1] ?? openedPaths.value[index - 1] ?? ''
      await router.replace({ query: { ...route.query, file: nextPath }, hash: route.hash })
      if (selectedPath.value === path) return
    }

    openedPaths.value = openedPaths.value.filter((openedPath) => openedPath !== path)
  }

  return { openedPaths, openedFiles, selectedPath, selectedFile, openFile, closeFile }
}
```

注意 `openedFiles` 里那句 `.filter((file): file is SourceFile => file !== undefined)`：这叫 **TypeScript 类型守卫（Type Predicate）**，它告诉编译器过滤完之后数组里再也没有 `undefined` 了，返回类型精准收窄为 `SourceFile[]`。

---

## Step 5：AI 代码审查排雷（Checklist）

- [ ] **是否出现了双份事实源？** 检查代码里有没有既定义了 `selectedPath = ref(...)` 又写了两个 `watch` 跟 `route.query` 互相同步——如果有，坚决打回！
- [ ] **更新 `query` 时有没有写 `{ ...route.query, file: path }`？** 如果直接写 `{ query: { file: path } }`，会把 URL 里其他潜在参数冲掉。
- [ ] **`FileTabs.vue` 的关闭按钮有没有 `@click.stop`？** 没有的话，点 `×` 关闭标签的瞬间会冒泡触发“选中该标签”，导致关不掉！
- [ ] **连续打开 A、B、C，关掉 B 后聚焦谁？关掉全部标签后会不会强制重开入口文件？** 务必亲手点一遍验证。

---

## Step 6：本章验收与提交

1. 执行 `pnpm type-check` 和 `pnpm test` 全部通过；
2. 浏览器手动走完完整链路：
   - 打开文件 A → 打开文件 B → 按浏览器「后退」按钮回到 A → 按「前进」按钮回到 B；
   - 复制当前地址栏（带 `?file=...`）在新标签页打开，确认直接定位到该文件；
   - 关闭全部标签页，确认展示空状态提示，不会弹回入口文件。
3. 提交里程碑：

```bash
git add .
git commit -m "feat: implement multi-file workspace with composable and URL state"
```
