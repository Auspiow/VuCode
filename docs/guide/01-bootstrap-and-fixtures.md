---
title: 01 · 从零初始化项目与数据契约先行
description: 从空目录初始化 Vue 3 + TypeScript + Vite 工程，彻底理解页面启动链路，先定义 SourceProject 数据契约，再引导 AI 实现内置示例加载器与第一个组件。
---

# 01 · 从零初始化项目与数据契约先行

这一章我们要完成三件事：
1. 从零创建干净的 Vue 3 + TypeScript + Vite 工程，搞懂浏览器是怎么从 `index.html` 一路启动到页面上的；
2. 学会一个受用终身的工程习惯：**写界面之前，先定义数据契约**；
3. 实践第一次“人定契约 → AI 写实现 → 人审代码”的完整闭环，把内置示例项目的源码加载并显示在页面上。

---

## Step 1：创建工程并清理脚手架

在你的工作目录下执行：

```bash
pnpm create vue@latest
```

交互提示按下面勾选：
- Project name：`vucode`
- TypeScript：**Yes**
- Vue Router：**Yes**（第 4 章用它同步 URL 状态）
- Pinia：**Yes**（保留插件位，第 4 章我们会对比何时用 Composable、何时用 Pinia）
- Vitest：**Yes**（用于单元测试）
- Prettier：**Yes**（统一代码格式）
- 其余选 No

进入目录安装依赖并启动：

```bash
cd vucode
pnpm install
pnpm dev
```

打开终端打印的 `http://localhost:5173`，看到 Vue 欢迎页就说明地基打好了。

### 给 TypeScript 加上一道重要护栏

打开 `tsconfig.app.json`，确认 `compilerOptions` 里开启了：

```json
{
  "compilerOptions": {
    "noUncheckedIndexedAccess": true
  }
}
```

**为什么必须开它？** 默认情况下，TypeScript 认为 `files[0]` 一定存在（类型为 `SourceFile`）；开了这个开关后，`files[0]` 的类型变成 `SourceFile | undefined`，逼着你和 AI 必须处理“数组为空”的情况，把线上最常见的 `Cannot read properties of undefined` 消灭在编译阶段。

### 先看懂四条常用命令

打开 `package.json` 的 `scripts`，你整个项目期间最常用的就是这四条：

- `pnpm dev`：启动本地热更新开发服务器
- `pnpm type-check`：执行 `vue-tsc --build`，对所有 `.ts` 和 `.vue` 做严格类型检查
- `pnpm test`：执行 `vitest run`，跑单元测试
- `pnpm build`：先类型检查再打包生产产物到 `dist/`

::: warning 新手高频误区
Vite 的 `pnpm dev` 为了追求秒级启动，**不会做完整 TypeScript 类型检查**！哪怕代码里类型写错了，浏览器里也可能照样运行。所以每完成一个小功能，都要习惯性跑一遍 `pnpm type-check`。
:::

---

## Step 2：5 分钟彻底搞懂 Vue 应用的启动链路

把脚手架自带的示例组件（`components/icons`、`TheWelcome.vue`、`views/` 等）删掉之前，先顺着文件追踪一遍：**浏览器到底是怎么把页面画出来的？**

```mermaid
flowchart LR
  HTML[index.html<br/>提供 #app 空盒子] --> Main[src/main.ts<br/>创建 Vue 实例并挂载]
  Main --> Router[src/router/index.ts<br/>把 / 路径映射到 App.vue]
  Router --> App[src/App.vue<br/>主应用界面]
  App --> Header[AppHeader.vue<br/>顶部标题栏]
```

1. **打开根目录 `index.html`**：
   ```html
   <div id="app"></div>
   <script type="module" src="/src/main.ts"></script>
   ```
   - `<div id="app"></div>` 是 Vue 接管页面的唯一挂载点。
   - `type="module"` 告诉浏览器启用原生 ES Module（支持 `import` / `export`）。当你访问开发服务器时，Vite 会拦截 `/src/main.ts`，实时把 TypeScript 和 `.vue` 单文件组件翻译成浏览器能懂的标准 JavaScript。

2. **看 `src/router/index.ts`**（精简为单一根路由，因为 VuCode 是单页工作台）：
   ```ts
   import { createRouter, createWebHistory } from 'vue-router'
   import App from '../App.vue'

   const router = createRouter({
     history: createWebHistory(import.meta.env.BASE_URL),
     routes: [{ path: '/', component: App }],
   })

   export default router
   ```
   - `import.meta.env.BASE_URL` 非常关键：本地开发时它是 `/`，将来部署到 GitHub Pages（如 `/VuCode/`）时 Vite 会自动替换成 `/VuCode/`，路由不会 404。

3. **看 `src/main.ts`**：
   ```ts
   import { createApp } from 'vue'
   import { createPinia } from 'pinia'
   import { RouterView } from 'vue-router'
   import router from './router'

   const app = createApp(RouterView)
   app.use(createPinia())
   app.use(router)
   app.mount('#app')
   ```
   - `createApp(RouterView)` 把路由出口作为根容器；
   - `app.use(...)` 是安装插件，必须在 `.mount('#app')` 之前完成。

---

## Step 3：先立数据契约，再写一行 UI 代码

现在想一个核心问题：VuCode 以后要支持 **3 种来源** 的代码——内置示例、本地文件夹、ZIP 压缩包。如果我们现在直接把内置示例的数据结构写死在组件里，第 5 章加文件夹导入时，整个界面都要推倒重来。

**架构师的做法是：先抽象出“与来源无关”的数据契约。**

新建 `src/types/project.ts`，亲手写下这两个接口（不要跳过，这是你控制整个项目的根基）：

```ts
export interface SourceFile {
  path: string
  content: string
}

export interface SourceProject {
  name: string
  entry: string | null
  files: SourceFile[]
}
```

看看这短短 10 行代码立下的规矩：
- **每个文件只有 `path` 和 `content`**：`path` 统一使用 `/` 分隔的相对路径（例如 `src/main.ts`），屏蔽 Windows 的 `\` 和 Mac/Linux 的 `/` 差异。
- **`entry: string | null`**：不是所有项目都有 `src/main.ts`，显式允许 `null` 让后续所有组件都必须考虑“没有入口文件”的情况。
- 以后不管是内置示例、文件夹还是 ZIP，只要能产出一个 `SourceProject`，工作台就完全不需要关心它从哪来。

---

## Step 4：准备一份内置示例项目（Fixtures）

在项目根目录创建 `fixtures/example-vue/src/`，放入 4~6 个迷你的真实代码文件，例如：
- `fixtures/example-vue/src/main.ts`（导入 `App.vue`）
- `fixtures/example-vue/src/App.vue`（导入组件和工具函数）
- `fixtures/example-vue/src/components/CounterCard.vue`
- `fixtures/example-vue/src/utils/format.ts`
- `fixtures/example-vue/src/types/counter.ts`

这份迷你项目会陪你走完全书：第 1 章拿它测试加载、第 3 章拿它测试文件树、第 7 章拿它测试依赖分析图。

---

## Step 5：第一次给 AI 下达「约束型任务单」

现在我们要写两个文件：
1. `src/services/fixtureLoader.ts`：把 `fixtures/example-vue/src/` 下的源码按纯文本读出来，组装成 `SourceProject`。
2. `src/components/AppHeader.vue`：顶部标题栏展示组件。

### 先懂一个 Vite 核心能力：`import.meta.glob`

浏览器里的 JavaScript 无法直接像 Node.js 那样去读硬盘目录。Vite 提供了一个编译期魔法叫 **`import.meta.glob`**：

```ts
const modules = import.meta.glob<string>(
  '../../fixtures/example-vue/src/**/*.{ts,js,vue,css,json,html,md,jsx,tsx}',
  {
    query: '?raw',
    import: 'default',
  },
)
```

它的意思是：**在打包/开发编译阶段**，Vite 帮我们扫描匹配这个路径模式的所有文件，加上 `?raw` 参数让 Vite 不要执行这些代码、而是把它们的**源代码原封不动当成字符串**打包进来。`modules` 是一个对象，键是文件路径，值是一个返回 `Promise<string>` 的异步加载函数。

### 给 AI 的实战 Prompt（可直接复制使用）

```text
请帮我实现以下两个文件，并严格遵守约束：

## 已有数据契约（src/types/project.ts）
export interface SourceFile {
  path: string
  content: string
}
export interface SourceProject {
  name: string
  entry: string | null
  files: SourceFile[]
}

## 任务 1：新建 src/services/fixtureLoader.ts
- 导出 `export async function loadFixtureProject(): Promise<SourceProject>`
- 使用 Vite 的 `import.meta.glob<string>('../../fixtures/example-vue/src/**/*.{ts,js,vue,css,json,html,md,jsx,tsx}', { query: '?raw', import: 'default' })` 读取内置示例源码
- 去掉路径前缀 `'../../fixtures/example-vue/'`，使路径形如 `'src/main.ts'`
- 按 `path` 字典序排序（localeCompare）
- 返回 `{ name: 'Example Vue Project', entry: 'src/main.ts', files }`
- 约束：禁止引入任何 Vue API

## 任务 2：新建 src/components/AppHeader.vue
- 使用 `<script setup lang="ts">` 和 `<style scoped>`
- 仅通过 `defineProps<{ title: string; description: string }>()` 接收数据
- 渲染主标题和一句话副标题，不做任何数据请求或状态管理

不要修改其他无关文件。
```

**拆解这份 Prompt 为什么能“管住 AI”**：
- 你给了**精确文件路径和函数签名**，AI 不会乱建文件夹或乱起名字；
- 你写明了 `query: '?raw', import: 'default'`，防止 AI 用 Vite 4 时代已废弃的 `as: 'raw'`；
- 你明确说“禁止引入任何 Vue API”“不要修改其他无关文件”，守住了五层架构边界。

---

## Step 6：读懂 AI 产出的代码并接进 `App.vue`

检查 AI 生成的 `src/services/fixtureLoader.ts`，核心实现应该非常精炼（20 行出头）：

```ts
import type { SourceProject } from '../types/project'

const FIXTURE_PREFIX = '../../fixtures/example-vue/'

const modules = import.meta.glob<string>(
  '../../fixtures/example-vue/src/**/*.{ts,js,vue,css,json,html,md,jsx,tsx}',
  {
    query: '?raw',
    import: 'default',
  },
)

export async function loadFixtureProject(): Promise<SourceProject> {
  const files = await Promise.all(
    Object.entries(modules).map(async ([path, load]) => ({
      path: path.slice(FIXTURE_PREFIX.length),
      content: await load(),
    })),
  )

  files.sort((a, b) => a.path.localeCompare(b.path))
  return { name: 'Example Vue Project', entry: 'src/main.ts', files }
}
```

**逐行看懂它做了什么**：
- `import type { SourceProject }`：加上 `type` 关键字告诉编译器“我只用它的类型，编译成 JS 后彻底擦除”，不会产生多余运行时代码。
- `Object.entries(modules)` 把 `{ 路径: 加载函数 }` 转成数组，再用 `Promise.all` **并发**加载所有文件内容，比 `for` 循环一个个 `await` 更快。
- `path.slice(FIXTURE_PREFIX.length)` 裁掉相对前缀，只留下干净的项目内路径 `src/main.ts`。

接着在 `src/App.vue` 里把它跑起来（先写最小可运行版本，把项目名和文件路径列出来）：

```vue
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import AppHeader from './components/AppHeader.vue'
import { loadFixtureProject } from './services/fixtureLoader'
import type { SourceProject } from './types/project'

const project = ref<SourceProject | null>(null)

onMounted(async () => {
  project.value = await loadFixtureProject()
})
</script>

<template>
  <main>
    <AppHeader title="VuCode" description="Explore and understand your codebase." />
    <section v-if="project">
      <h2>{{ project.name }}</h2>
      <ul>
        <li v-for="file in project.files" :key="file.path">
          {{ file.path }}
        </li>
      </ul>
    </section>
  </main>
</template>
```

**顺手搞懂这里出现的 4 个 Vue 基础语法**：
- `ref<SourceProject | null>(null)`：创建一个**响应式容器**。在 `<script>` 里读写要加 `.value`，在 `<template>` 里 Vue 自动解包直接写 `project`。
- `onMounted(...)`：生命周期钩子，组件第一次挂载到真实 DOM 后自动执行一次。
- `v-if="project"`：条件渲染，数据还没加载完时不渲染里面的内容，避免报错。
- `v-for="file in project.files" :key="file.path"`：列表渲染，`:key` 必须用唯一稳定标识（这里是文件路径），**永远不要偷懒用数组下标当 key**。

---

## Step 7：AI 代码审查排雷（Checklist）

提交前，按下面 4 条检查 AI 写出的代码：

- [ ] `fixtureLoader.ts` 里是否用了废弃的 `{ as: 'raw' }`？（必须是 `{ query: '?raw', import: 'default' }`）
- [ ] `App.vue` 里有没有直接写 `import.meta.glob`？（如果有，说明 AI 破坏了分层，打回让它挪进 `services/`）
- [ ] `AppHeader.vue` 里有没有把标题写死成 `'VuCode'` 而不是用 `props.title`？
- [ ] 运行 `git status` 检查，AI 有没有顺手改了 `vite.config.ts` 或其他无关文件？

---

## Step 8：本章验收与提交

依次执行：

```bash
pnpm type-check
pnpm dev
```

1. `pnpm type-check` 零报错；
2. 浏览器打开页面能看到 VuCode 标题与 `fixtures/example-vue` 下的所有排序后文件路径。
3. 提交你的第一个里程碑：

```bash
git add .
git commit -m "feat: initialize VuCode with fixture-based project loader"
```
