---
title: 05 · 本地文件夹与 ZIP 导入、安全边界与可取消异步
description: 实现纯浏览器端本地目录与 ZIP 归档导入，建立防敏感文件与防 ZIP 炸弹的安全护栏，运用动态分包、shallowRef 与 AbortController 彻底消灭异步竞态。
---

# 05 · 本地文件夹与 ZIP 导入、安全边界与可取消异步

到目前为止，VuCode 只能看我们写死的内置示例。这一章要让它蜕变成一个**真正能打开你电脑上任意前端项目的生产力工具**——支持导入本地文件夹和 `.zip` 压缩包。

但只要程序开始接收**不可信的外部用户输入**，工程难度就上了一个台阶。新手直接让 AI 写“加个上传文件夹和 ZIP 的功能”，AI 写出来的往往是玩具代码，一选真实项目（带 200MB 的 `node_modules` 或 `.env` 密钥文件）就会把浏览器干崩。

这一章我们重点建立三道工程师意识：**安全与资源护栏、性能按需分包、异步竞态取消**。

---

## Step 1：写导入器前，先立下安全与资源护栏（`src/services/projectImport.ts`）

先问自己五个“坏情况”问题：
1. 用户直接选了整个项目文件夹，里面有几万个文件的 `node_modules/` 和 `.git/` 怎么办？→ **必须跳过忽略目录和以 `.` 开头的隐藏文件/目录（顺便天然避开 `.env`）**。
2. 仓库里有 `secrets.json`、`credentials.yaml`、`private_key.txt` 这类敏感文件怎么办？→ **用正则直接过滤掉，根本不读进内存**。
3. 用户传了一个 50MB 的图片或编译产物怎么办？→ **只读取支持的代码文本扩展名，且限制单文件上限（`512 KiB`）、总文件数上限（`1000` 个）、总字节上限（`10 MiB`）**。
4. 用户上传恶意构造的 **ZIP 炸弹**（压缩包只有 1MB，解压出来 10GB）怎么办？→ **流式解压，每读一块就累加真实字节数，一旦超限立刻中断，绝不轻信 ZIP 头部宣称的 `uncompressedSize`！**
5. 怎么自动猜测导入项目的入口文件？→ **按优先级列表找 `src/main.ts`、`src/main.js`、`index.html` 等，找不到就诚实返回 `entry: null`**。

把以上共用规则全部收拢进 `src/services/projectImport.ts`（导出 `sourcePath(filename)` 与 `createSourceProject(name, files)`），这样**文件夹导入**和**ZIP 导入**就能共用同一套铁律，不会两边规则不一致！

---

## Step 2：设计异步调度架构（图解三件法宝）

```mermaid
flowchart LR
  UI[ProjectImport.vue<br/>选择文件夹 / ZIP / 示例 / 取消] --> Comp[useProjectImport.ts<br/>统一调度器 run]
  Comp --> F[fixtureLoader.ts]
  Comp --> D[folderProjectLoader.ts<br/>进度回调 + AbortSignal]
  Comp -. "动态 import() 按需分包" .-> Z[zipProjectLoader.ts<br/>@zip.js/zip.js 流式解压]
  D --> Guard[projectImport.ts<br/>安全过滤与上限检查]
  Z --> Guard
  Comp --> State["project = shallowRef&lt;SourceProject | null&gt;(null)"]
```

动手前先彻底搞懂这里用到的 **3 个硬核前端技术**：

### 法宝 1：`AbortController` 与 `AbortSignal`（消灭异步竞态）
想象这个真实场景：用户先导入一个大文件夹（读取需要 3 秒），第 1 秒时他等不及，点了「取消」或者「加载示例」。
- 如果不做取消机制：示例 50ms 就加载好了，2 秒后旧文件夹读取完，**啪地一下把页面覆盖回旧文件夹**！
- **标准解法**：给每次异步读取配一个 `new AbortController()`，把它的 `signal` 传进 loader。每当发起新任务、点取消或组件销毁（`onScopeDispose`）时，调用 `current?.abort()`。Loader 每读一个文件前调用 `signal?.throwIfAborted()` 立即停工；`run()` 函数收到结果或报错时，只要发现 `signal.aborted` 为真就直接静默返回，绝不污染新状态！

### 法宝 2：`shallowRef` 拯救大项目性能
导入一个 500 个文件的项目，`SourceProject` 里有几百个几千行的代码字符串。
- 用 `ref<SourceProject | null>(null)`：Vue 会深度递归，把数组和每个文件对象全包成响应式 `Proxy`；
- 用 `shallowRef<SourceProject | null>(null)`：Vue 只监听 `project.value` 整体被替换的那一下，因为源码文件是只读的，这样既省内存又快得多。

### 法宝 3：动态 `import()` 按需加载 ZIP 库
先安装纯浏览器 ZIP 解压库：

```bash
pnpm add @zip.js/zip.js
```

在 `useProjectImport.ts` 里，**不要在文件顶部静态 `import { loadZipProject }`**，而是等用户真点了“导入 ZIP”再加载：

```ts
function importZip(file: File) {
  return run('Reading ZIP…', async (signal) => {
    const { loadZipProject } = await import('../services/zipProjectLoader')
    return loadZipProject(file, signal)
  })
}
```

Vite 打包时会自动把 `zipProjectLoader.ts` 和 `@zip.js/zip.js` 单独切成一个异步 chunk，用户不导入 ZIP 时首屏一个字节都不会下载！

---

## Step 3：给 AI 下达「约束型任务单」

```text
请帮我实现本地文件夹与 ZIP 导入功能，严格遵守安全护栏与异步取消架构：

## 1. 新建 src/services/projectImport.ts（纯 TS）
- 导出常量：`MAX_FILE_BYTES = 512 * 1024`、`MAX_PROJECT_BYTES = 10 * 1024 * 1024`、`MAX_SOURCE_FILES = 1000`
- 导出 `sourcePath(filename: string): string | undefined`：
  - 将 `\` 统一替换为 `/`
  - 过滤超过 1024 字符、超过 24 层目录、含控制字符、含隐藏段（以 `.` 开头）、位于 `node_modules`/`dist`/`build`/`coverage`/`vendor`/`__macosx` 下的路径
  - 用正则过滤敏感文件名（secrets/credentials/passwords/private_key/tokens.json 等）
  - 仅放行 `supportedSourceExtensions` 支持的文本扩展名
- 导出 `createSourceProject(name: string, files: SourceFile[]): SourceProject`：排序、校验非空、从常见入口候选列表自动匹配 `entry`

## 2. 新建 src/services/folderProjectLoader.ts（纯 TS）
- 签名：`loadFolderProject(pickedFiles: readonly File[], signal?: AbortSignal, onProgress?: (done: number, total: number) => void): Promise<SourceProject>`
- 基于 `file.webkitRelativePath` 剥离顶层文件夹名作为项目名
- 检查重复路径、单文件/总文件数/总字节上限
- 逐文件调用 `await file.text()` 读取内容，读写前后都检查 `signal?.throwIfAborted()` 并触发 `onProgress`

## 3. 新建 src/services/zipProjectLoader.ts（纯 TS，使用 @zip.js/zip.js）
- 签名：`loadZipProject(file: File, signal?: AbortSignal): Promise<SourceProject>`
- 限制压缩包最大 25 MiB、最多 5000 条目；跳过目录和软链接；拒绝加密 ZIP
- 必须用 `WritableStream` + `TextDecoder({ stream: true })` 流式读取并实时累加 `bytesRead`，超过上限立即抛出错误（防 ZIP 炸弹）
- `try / finally` 中务必 `await archive.close()` 释放资源
- 自动剥离 GitHub 下载包常见的单层顶层包装目录（`projectRoot`）

## 4. 新建 src/composables/useProjectImport.ts 与 src/components/ProjectImport.vue
- `useProjectImport` 使用 `shallowRef<SourceProject | null>(null)`、`workspaceKey`、统一的 `run(message, read, example)` 调度器和 `AbortController`
- `importZip` 必须使用 `await import('../services/zipProjectLoader')` 动态导入
- `finally` 中必须判断 `if (current === controller)` 才清理状态，并用 `onScopeDispose(cancel)` 清理
- `ProjectImport.vue` 提供 Folder（`<input webkitdirectory>`）、ZIP、Example、Clear 与加载中的 Cancel 按钮
```

---

## Step 4：精读 `useProjectImport.ts` 中最容易写错的 30 行

仔细核对 AI 写出的 `run()` 函数，这 30 行里藏着前端异步状态机的全部精髓：

```ts
async function run(message: string, read: ProjectReader, example = false) {
  cancel()
  const controller = new AbortController()
  const { signal } = controller
  current = controller
  label.value = message

  try {
    const nextProject = await read(signal)
    if (signal.aborted) return

    project.value = nextProject
    isExample.value = example
    workspaceKey.value++
  } catch (cause) {
    if (signal.aborted) return

    error.value = cause instanceof Error ? cause.message : 'Could not read the project.'
  } finally {
    if (current === controller) {
      current = undefined
      label.value = ''
      progress.value = null
    }
  }
}
```

盯紧这三个细节：
1. **开头先 `cancel()`**：只要用户发起了新导入，哪怕旧导入还在跑，立刻掐断。
2. **`catch` 里先判断 `if (signal.aborted) return`**：取消任务时 `throwIfAborted()` 会抛出 `AbortError`，这是用户主动取消，**绝对不能把它当成红色错误提示弹给用户**！
3. **`finally` 里必须写 `if (current === controller)`**：旧任务被中止后会立刻走进它的 `finally`；如果没加这个判断，旧任务的 `finally` 会顺手把新任务刚设置的 `label.value = 'Loading example…'` 清空！

另外在 `App.vue` 里监听 `project` 变化时，还要顺手做两件事：
- 调用 `reset()` 清空旧项目的搜索框和扩展名勾选；
- 当切换新项目（`!nextProject || workspaceKey.value > 1`）且 URL 里残留旧 `?file=` 参数时，用 `router.replace` 清理掉它，避免旧文件路径带进新项目。

---

## Step 5：AI 代码审查排雷（Checklist）

- [ ] **打开 `zipProjectLoader.ts` 检查防炸弹逻辑**：AI 是不是偷懒直接调用了 `entry.getData(new TextWriter())` 而没有限制流式读取字节数？如果是，打回改成 `WritableStream` 限流。
- [ ] **检查 `archive.close()`**：是不是放在 `finally` 里确保报错或取消时也能关闭句柄？
- [ ] **检查 `input` 重复选择同一个文件**：用户在 `<input type="file">` 选完一次再点取消、重新选**同一个**文件/文件夹时，如果不在 `change` 事件里重置 `input.value = ''`，浏览器不会再触发 `change` 事件！确认 `ProjectImport.vue` 处理了这个经典浏览器坑。
- [ ] **检查 `shallowRef` 与动态导入**：确认 `project` 是 `shallowRef`，且 `zipProjectLoader` 没有被顶层静态 `import`。

---

## Step 6：本章验收与提交

1. 跑 `pnpm type-check` 和 `pnpm build`，打开 `dist/assets/` 确认 `zip` 相关代码已单独分包；
2. **第一次自举体验**：在运行中的 VuCode 点击导入本地目录，**直接选中你正在写的 `VuCode` 文件夹本身**！确认 `node_modules` 和 `.git` 被自动过滤，文件树和代码高亮秒开；
3. 找一个大文件夹测试加载中途点 Cancel，确认立即中断且不弹错误警告；
4. 提交里程碑：

```bash
git add .
git commit -m "feat: add cancellable folder and ZIP project imports with guardrails"
```
