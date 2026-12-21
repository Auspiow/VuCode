# VuCode: A Practical Introduction to Vue and Frontend Architecture

## 实验教材 · Laboratory Manual

**Vue 3 · TypeScript · Vite · pnpm**

> Explore and understand your codebase.

我们将围绕一个真实的软件工程问题展开：如何把一组源文件变成一个可搜索、可导航、可分析的交互式代码浏览器。

## Contents

- [Lab 01 — 从入口到第一个组件](#lab01)
- [Lab 02 — 响应式工作台、组件事件与语法高亮](#lab02)
- [Lab 03 — 递归文件树与组件接口](#lab03)
- [Lab 04 — 路由与 URL 状态](#lab04)
- [Lab 05 — Pinia 与状态所有权](#lab05)
- [Lab 06 — 本地项目导入与组合式函数](#lab06)
- [Lab 07 — 编写静态依赖分析器](#lab07)
- [Lab 08 — 将依赖分析结果可视化](#lab08)
- [Lab 09 — 持久化、测试与重构](#lab09)
- [Lab 10 — 工程化与发布](#lab10)
- [Appendix A — Day 2 视觉系统参考实现](#appendix-a)
- [Appendix B — JavaScript / TypeScript 快速参考](#appendix-b)
- [Appendix C — 调试与实验提交规范](#appendix-c)

## 0. Before You Begin

### 0.1 我们正在构建什么？

VuCode 是一个本地优先的浏览器端代码架构探索工具。与在线 IDE 不同，它不负责执行或编译用户导入的项目。用户选择目录后，VuCode 读取文件内容，分析静态模块引用，用有向图呈现文件间的依赖关系。

最终产品包括示例项目、本地目录导入、文件树与搜索、代码高亮、依赖图、直接与反向依赖、学习笔记以及 JSON 导出。第一版不支持任意代码执行、GitHub 登录、远程仓库导入、完整 TypeScript/Vite 解析规则或运行时调用链。静态 import 关系并不等于函数调用关系，也不等于 Vue 组件树。

```text
内置 fixtures ── fixtureLoader ──┐
                                 ├── SourceProject ── 文件树 / 代码查看器
本地文件选择 ── fileReader ───────┘         │
                                          └── Parser → Resolver → Analyzer
                                                                   │
                                                          AnalysisResult
                                                                   │
                                                          Graph / Inspector
```

### 0.2 项目

```text

```

| 功能                               | 已有证据                                     | 教材处理           |
| ---------------------------------- | -------------------------------------------- | ------------------ |
| Vite raw/glob、SourceProject       | 快照有实现                                   | Lab 01 复盘        |
| 搜索、选中文件、Props/Emits        | 快照有实现                                   | Lab 02 复盘        |
| Shiki token 高亮                   | 快照及运行截图                               | Lab 02 复盘        |
| Design Tokens、三字体              | 快照含前两种字体，后续截图显示副标题字体效果 | Lab 02 统一基线    |
| Router / Pinia                     | main.ts 已注册，路由表为空，无业务 Store     | Lab 04/05 正式使用 |
| 类型筛选、递归树、项目导入、依赖图 | 尚无实现证据                                 | Lab 03–08          |
| 笔记、测试、部署                   | 尚无验证证据                                 | Lab 09–10          |

**当前进度的读者：先完成 Lab 02 最后的 Checkpoint 2C，确认本地代码与教材基线一致，然后直接开始 Lab 03。** 不要重新执行脚手架初始化。快照之后的具体字号、主题、文件重命名和提交状态未得到新源码确认，以你的工作区为准。

### 0.3 工具与术语

- Node.js：在操作系统上运行 JavaScript，负责运行开发工具，不是 VuCode 网页的运行环境。
- pnpm：下载依赖、管理 lockfile、运行 package.json 中定义的命令。本教材不使用其他包管理器命令。
- Vite：开发服务器和构建工具。开发时按需转换模块，构建时产出浏览器可运行的文件。
- Vue：负责组件、响应式数据和视图渲染。
- TypeScript：为 JavaScript 提供静态类型检查；多数类型信息在转换后不再存在于运行时。
- Git：记录源文件变化。每个 Lab 验收后形成可回退的小版本。

安装当前 Vite 所支持的 Node.js LTS 与 pnpm。已有工程先在项目根目录（含 `package.json` 的目录）执行：

```bash
node -v
pnpm -v
git status
pnpm install
pnpm dev
```

终端出现 Local 地址后，在浏览器打开它。按 `Ctrl+C` 停止开发服务器。另开一个终端进行类型检查。

`pnpm dev` 实际是执行 package.json 的 `scripts.dev`；`pnpm add` 是安装依赖；`pnpm exec` 是执行项目依赖提供的命令。查看 package.json 确认有哪些脚本。教材约定存在 `dev`、`build`、`preview` 和 `type-check`；若无 `type-check`，根据脚手架的 TS project references 配置 `vue-tsc --build`，单一 tsconfig 才适合直接 `vue-tsc --noEmit`。不以 Vite 构建成功代替类型检查。

### 0.4 如何完成一个 Lab

每一章都采用同一种节奏：理解问题 → 阅读指定概念 → 创建或修改一个文件 → 运行并观察 → 解释连接关系 → 验收。标记为「完整文件」的代码可以直接替换；标记为「插入/替换片段」的代码不能单独构成文件，保留未指定的内容。路径大小写必须一致。

不要将所有后续章节的文件一次性创建。代码块是供学习的参考实现，不是要求逐字默写的答案。每次可以让 AI 生成缺失的样式或细节，但请给它当前文件内容、目标接口和限制。不要让 AI 默默改动其他模块。

每章结束记录以下内容（可保存在 `docs/labs/lab-XX.md`）：实际运行命令和结果、修改文件、一个数据流图、一个自己完成的修改、一项已知限制、commit hash。Checkpoints 是本地验收标准，不是自动评分结果。未执行的测试不得标为通过。

### 0.5 关于本教材代码

Lab 01–02 根据已上传源码重建；后续是针对该基线设计的参考实现。上传包没有完整 fixtures、package.json、锁文件、tsconfig、Vite 配置，无法在原工程上执行完整构建。未来库 API 可能随版本变化，安装后以锁定版本的类型声明和链接文档核对。不要用 `any` 或关闭类型检查掩盖错误。

---

<a id="lab01"></a>

# Lab 01 — From Modules to Components

**问题：一个浏览器页面是怎样从多个源文件构建出来的？**

完成后，你应能从 `index.html` 追踪到 `main.ts`、`App.vue` 和子组件；理解 `import`、类型契约、Vite 的 raw/glob；得到一个能显示八个示例文件路径的页面。

### 1.1 Reading

先读 [Vue 简介：什么是 Vue / 单文件组件](https://cn.vuejs.org/guide/introduction.html)、[MDN 模块：导出和导入](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Modules)、[Vite Glob Import](https://cn.vite.dev/guide/features.html#glob-import)。读完后再回到此处做实验，不必阅读整站文档。

### 1.2 Step 1 — Create and run a minimal application

仅从零开始者执行：

```bash
pnpm create vue@latest
```

项目名 `vucode`，选择 TypeScript，可启用 Vue Router 与 Pinia（当前基线已安装它们），暂不要求其他可选功能。进入新项目后 `pnpm install`、`pnpm dev`。清理脚手架 demo 前先确认可以运行。

打开根目录 `index.html`。找到类似以下代码：

```html
<div id="app"></div>
<script type="module" src="/src/main.ts"></script>
```

`id="app"` 是元素的属性。`type="module"` 告诉浏览器把脚本作为 ES Module 加载。Vue 的挂载点就是这一个元素，不是整个文档。Vite 在开发和构建阶段处理 `.vue`、`.ts`，浏览器不直接执行未经转换的一般 Vue SFC 或 TS。

**完整文件：`src/main.ts`（本实验最小版本）**

```ts
import { createApp } from 'vue'
import App from './App.vue'

createApp(App).mount('#app')
```

`import { createApp }` 是具名导入；`import App` 是默认导入。`./` 表示从当前模块所在目录出发。`vue` 是裸模块标识，由构建工具解析到依赖包。`mount('#app')` 将根组件渲染到 HTML 中相应元素。后续 `app.use(router)`、`app.use(createPinia())` 是安装插件，不等于挂载，也不会凭空创建页面或 Store。

**完整文件：`src/App.vue`（临时）**

```vue
<script setup lang="ts">
const title = 'VuCode'
</script>

<template>
  <h1>{{ title }}</h1>
</template>
```

SFC（Single File Component）把逻辑、模板、样式组合在一个 `.vue` 文件。`script setup` 的顶层绑定可以被本组件模板直接引用。`{{ title }}` 是文本插值，Vue 把表达式结果显示为文本。

**Checkpoint 1A.** 将 title 改为 `Hello, VuCode`，观察页面更新。恢复标题。解释谁执行了 main.ts、谁创建了 App 组件，以及浏览器看到的 DOM 与源文件有什么区别。

### 1.3 Step 2 — Model the data before writing UI

一个文件不必是真实操作系统文件对象；对 VuCode 而言，只要知道项目内路径和源代码文本，就能浏览它。

**新建：`src/types/project.ts`（完整）**

```ts
export interface SourceFile {
  path: string
  content: string
}

export interface SourceProject {
  name: string
  entry: string
  files: SourceFile[]
}
```

`interface` 描述对象应具备哪些属性；`SourceFile[]` 表示元素类型为 SourceFile 的数组。`export` 使其他模块可以引用它；`import type` 只引入类型，不执行模块中的值导入。类型不是自动验证外部数据的运行时程序。

例：`{ path: 'src/App.vue', content: '<template>...</template>' }` 是 SourceFile。文件名可由路径计算，不必另存 `name`；行数也可从 content 计算。整个 SourceProject 是内存数据结构，不是需要输出到磁盘的 `data.ts`。

### 1.4 Step 3 — Create a fixture project

Fixture 是为开发与测试准备的稳定输入。把演示项目放在根目录的 `fixtures/example-vue/src/`，而不是 VuCode 自己的 `src/`。两者虽然都有 `main.ts`、`App.vue`，但意义完全不同：前者是被观察对象，后者是应用自身代码。

从零开始者创建以下八个文件；已有工程可保留自己的同名样本。以下是教材自编的可分析样本，不要求单独运行该示例项目。

```text
fixtures/example-vue/src/
├── main.ts
├── App.vue
├── assets/main.css
├── components/Editor.vue
├── components/StatusBar.vue
├── stores/project.ts
├── types/project.ts
└── utils/format.ts
```

`fixtures/example-vue/src/main.ts`

```ts
import { createApp } from 'vue'
import App from './App.vue'
import './assets/main.css'
createApp(App).mount('#app')
```

`fixtures/example-vue/src/App.vue`

```vue
<script setup lang="ts">
import Editor from './components/Editor.vue'
import StatusBar from './components/StatusBar.vue'
</script>
<template>
  <Editor />
  <StatusBar />
</template>
```

`fixtures/example-vue/src/components/Editor.vue`

```vue
<script setup lang="ts">
import { project } from '../stores/project'
import { formatName } from '../utils/format'
const title = formatName(project.name)
</script>
<template>
  <section>
    <h2>{{ title }}</h2>
  </section>
</template>
```

`fixtures/example-vue/src/components/StatusBar.vue`

```vue
<script setup lang="ts">
import { project } from '../stores/project'
</script>
<template>
  <footer>{{ project.name }}</footer>
</template>
```

`fixtures/example-vue/src/stores/project.ts`

```ts
import type { Project } from '../types/project'
export const project: Project = { name: 'Example' }
```

`fixtures/example-vue/src/types/project.ts`

```ts
export interface Project {
  name: string
}
```

`fixtures/example-vue/src/utils/format.ts`

```ts
export function formatName(name: string) {
  return name.trim()
}
```

`fixtures/example-vue/src/assets/main.css`

```css
body {
  margin: 0;
}
```

检查应用 tsconfig 是否仅包含 VuCode 的 `src` 和所需声明，而不是意外将 fixtures 当作本应用普通 TS 文件。如果脚手架设置了 broad include，按原配置调整，不要覆盖其他配置。

### 1.5 Step 4 — Load source as text

**新建：`src/services/fixtureLoader.ts`（完整）**

```ts
import type { SourceProject } from '../types/project'

const FIXTURE_PREFIX = '../../fixtures/example-vue/'
const modules = import.meta.glob<string>(
  '../../fixtures/example-vue/src/**/*.{ts,js,vue,css,json,html,md}',
  { query: '?raw', import: 'default', eager: true },
)

export function loadFixtureProject(): SourceProject {
  const files = Object.entries(modules)
    .map(([path, content]) => ({
      path: path.slice(FIXTURE_PREFIX.length),
      content,
    }))
    .sort((a, b) => a.path.localeCompare(b.path))
  return { name: 'Example Vue Project', entry: 'src/main.ts', files }
}
```

逐段理解：`import.meta.glob` 是 Vite 的编译期特性，路径必须是可静态分析的字面量；`**/*` 递归匹配子目录；`?raw` 把文件作为字符串引入，`import: 'default'` 取字符串导出，`eager: true` 让导入结果直接是字符串，而不是等待调用的异步函数。

假设 `modules` 中有一项：

```ts
{ '../../fixtures/example-vue/src/main.ts': 'import ...' }
```

`Object.entries` 将其变为 `[['../../fixtures/example-vue/src/main.ts', 'import ...']]`；`map(([path, content]) => ...)` 对每个二元数组进行数组解构并返回新对象；`slice` 去掉公共前缀；`sort` 对新数组排序。最终 path 是 `src/main.ts`，content 仍是源文本。

如果 TS 不认识 glob，检查 `vite/client` 类型声明，而非在代码里添加 `any`。这个 loader 只能处理 Vite 构建时可知的文件，不能扫描用户电脑上的任意目录；Lab 06 会引入另一种 loader。

### 1.6 Step 5 — Build the first reusable components

**新建：`src/components/AppHeader.vue`（完整）**

```vue
<script setup lang="ts">
defineProps<{ title: string; description: string }>()
</script>
<template>
  <header class="app-header">
    <h1>{{ title }}</h1>
    <p>{{ description }}</p>
  </header>
</template>
```

`defineProps` 是 Vue 编译器宏，声明组件接收的输入，不需要从 vue 导入。调用组件类似给函数传参数，但组件实例还可以拥有自身状态和生命周期。

**新建：`src/components/FileList.vue`（完整，Lab 02 扩展）**

```vue
<script setup lang="ts">
import type { SourceFile } from '../types/project'
defineProps<{ files: SourceFile[] }>()
</script>
<template>
  <section>
    <h2>Project Files</h2>
    <p>{{ files.length }} files</p>
    <ul>
      <li v-for="file in files" :key="file.path">{{ file.path }}</li>
    </ul>
  </section>
</template>
```

`v-for` 重复渲染；`file` 是当前项；`:key` 是 Vue 用于识别列表项的稳定标识。不要使用数组下标作为可重排文件的身份。`:files` 是 `v-bind:files` 的简写，传入 JS 表达式；`files="demoProject.files"` 则是普通字符串属性。

**替换：`src/App.vue`（完整）**

```vue
<script setup lang="ts">
import AppHeader from './components/AppHeader.vue'
import FileList from './components/FileList.vue'
import { loadFixtureProject } from './services/fixtureLoader'
const demoProject = loadFixtureProject()
</script>
<template>
  <main>
    <AppHeader title="VuCode" description="Explore and understand your codebase." />
    <h2>{{ demoProject.name }}</h2>
    <p>Entry: {{ demoProject.entry }}</p>
    <FileList :files="demoProject.files" />
  </main>
</template>
```

### 1.7 Connections and checkpoint

```text
index.html → main.ts → App.vue
                        ├── AppHeader (title, description)
                        ├── FileList (files)
                        └── fixtureLoader → fixtures (raw text)
                                  └── types/project.ts (type only)
```

注意这张图混合标注了加载关系与组件输入；严谨的模块依赖图只画 import，组件树只画实际渲染关系。两者不是同一回事。

**Checkpoint 1B.** 页面显示项目名、入口和八个文件；添加一个样本 `.ts` 文件后列表增加一项。删除测试样本并确认恢复。打开 DevTools Console 确认没有将样本业务逻辑作为 VuCode 应用运行。不要在样本中添加危险代码来验证。

**Questions to answer.** 为什么 `FileList` 不直接 import loader？为什么 `?raw` 不会创建另一个 Vue 应用？为什么 `SourceFile` 不需要 `name`？解释 `import type` 的意义。至少独立修改一个列表显示字段。

**Submission.** 记录页面截图及启动、类型检查结果；建议 commit：`feat: initialize VuCode with fixture source loading`。

---

<a id="lab02"></a>

# Lab 02 — Reactive State and the Code Workspace

**问题：当用户点击文件时，为什么另一个组件能够自动展示新内容？**

本实验从静态列表升级到实际运行截图所展示的工作台。完成后能够搜索、选择文件、显示源码、行号和语法高亮；理解响应式状态、事件、异步任务及统一视觉规范。

### 2.1 Reading and preparation

- [响应式基础](https://cn.vuejs.org/guide/essentials/reactivity-fundamentals.html)：ref、reactive、模板解包、DOM 更新时机。
- [计算属性](https://cn.vuejs.org/guide/essentials/computed.html)：缓存与最佳实践。
- [侦听器](https://cn.vuejs.org/guide/essentials/watchers.html)：数据源、watchEffect、回调清理。
- [Props](https://cn.vuejs.org/guide/components/props.html)：声明、单向数据流；[组件事件](https://cn.vuejs.org/guide/components/events.html)：触发和监听、事件参数。
- [表单输入绑定](https://cn.vuejs.org/guide/essentials/forms.html)：文本输入；[Shiki](https://shiki.style/guide/install)：安装、shorthand API、[Web Bundle](https://shiki.style/guide/bundles)。

如果对箭头函数、数组操作或解构不熟悉，先完成 Appendix B 的前五个小实验。

### 2.2 Step 1 — Make state reactive

普通变量被重新赋值后，Vue 没有自动追踪这次赋值的机制。`ref()` 返回一个具有 `.value` 属性的响应式容器。Vue 在响应式上下文读取该属性时追踪依赖；修改时通知依赖它的计算或渲染。以下代码可以在 SFC 的 script setup 中临时试验：

```ts
import { ref, computed } from 'vue'
const count = ref(2)
const doubled = computed(() => count.value * 2)
count.value += 1
console.log(doubled.value) // 6
```

`const count` 表示不能重新绑定变量本身，不表示不能改变 `count.value`。在模板的顶层绑定中 Vue 通常自动解包 ref，所以可以写 `{{ count }}`；脚本中使用 `.value`。

`reactive({ count: 0 })` 则返回对象代理，读取和修改对象属性可被追踪。将 `const { count } = state` 解构为普通数字后，不再跟踪原属性。当前项目优先使用 ref；之后会学习 `storeToRefs`。

**原始状态与派生状态。** 用户可以主动改变搜索词和选中路径；当前文件对象、搜索结果由它们推导，不应独立保存三份相互竞争的数据。

| 数据          | 表达形式 | 谁负责写入         |
| ------------- | -------- | ------------------ |
| demoProject   | 普通对象 | fixtureLoader      |
| selectedPath  | ref      | App 的点击处理函数 |
| keyword       | ref      | 输入框             |
| selectedFile  | computed | 不主动写入         |
| filteredFiles | computed | 不主动写入         |

**替换 `src/App.vue` 的 script setup（完整脚本；模板下一步修改）**：

```vue
<script setup lang="ts">
import { ref, computed } from 'vue'
import AppHeader from './components/AppHeader.vue'
import FileList from './components/FileList.vue'
import CodeViewer from './components/CodeViewer.vue'
import { loadFixtureProject } from './services/fixtureLoader'

const demoProject = loadFixtureProject()
const selectedPath = ref(
  demoProject.files.find((file) => file.path === demoProject.entry)?.path ??
    demoProject.files[0]?.path ??
    '',
)
const keyword = ref('')
const selectedFile = computed(() =>
  demoProject.files.find((file) => file.path === selectedPath.value),
)
const filteredFiles = computed(() =>
  demoProject.files.filter(({ path }) => path.toLowerCase().includes(keyword.value.toLowerCase())),
)
function selectFile(path: string) {
  selectedPath.value = path
}
</script>
```

这里先创建了尚未存在的 CodeViewer 的 import，完成 2.4 后再运行。若要逐步运行，可临时注释该 import 与对应模板。

把 `computed` 里的两层函数展开来看：外层无参数的函数交给 Vue，负责返回计算结果；内层 `file => ...` 交给 find，负责判断一个文件是否匹配。`find` 返回第一个满足条件的对象或 undefined；`filter` 返回所有匹配项组成的数组。`({ path })` 是接收整个对象时解构 `path` 属性，等价于 `file => file.path...` 中读取属性。

初始化使用 `?.`（遇到 null/undefined 则安全返回 undefined）和 `??`（仅空值时取右侧）。这保证入口不存在时回退首文件，空项目时不会抛异常。computed 根据所读取的响应式依赖失效并按需重新计算，有缓存；普通函数每次被调用都重新执行。

**Predict before running.** 当关键词变成 `TS` 时，为什么 `main.ts` 仍然匹配？当关键词变成不存在的字符串时，右边代码应消失吗？教材选择保留已打开文件，搜索只影响列表。

### 2.3 Step 2 — Connect parent and child with events

**替换 `src/components/FileList.vue` 的 script 和 template；已有样式保留（新读者样式见 Appendix A）。**

```vue
<script setup lang="ts">
import type { SourceFile } from '../types/project'
defineProps<{ files: SourceFile[]; selectedPath: string }>()
const emit = defineEmits<{ select: [path: string] }>()
</script>
<template>
  <section class="file-list">
    <div class="file-list-header">
      <h2>Project Files</h2>
      <span>{{ files.length }} files</span>
    </div>
    <ul>
      <li v-for="file in files" :key="file.path">
        <button
          type="button"
          class="file-item"
          :class="{ active: file.path === selectedPath }"
          :aria-current="file.path === selectedPath ? 'true' : undefined"
          @click="emit('select', file.path)"
        >
          {{ file.path }}
        </button>
      </li>
    </ul>
    <p v-if="files.length === 0" class="empty-state">No matching files.</p>
  </section>
</template>
```

`defineEmits<{ select: [path: string] }>()` 中的 `[path: string]` 是 TypeScript 具名元组，描述事件的参数列表。`emit('select', file.path)` 通知直接父组件；不是修改父组件的变量，也不会像 DOM 事件那样跨组件冒泡。

`@click` 监听 DOM 点击；`:class` 绑定 class，active 为真才增加类名；`v-if` 条件渲染元素。`aria-current` 向辅助技术描述当前选中的项。

**替换 `src/App.vue` 的 template（完整模板；样式见 Appendix A）**：

```vue
<template>
  <main class="app">
    <AppHeader title="VuCode" description="Explore and understand your codebase." />
    <section class="project-info">
      <h2>{{ demoProject.name }}</h2>
      <p>Entry: {{ demoProject.entry }}</p>
    </section>
    <div class="workspace">
      <aside class="sidebar">
        <input
          v-model="keyword"
          class="search-input"
          placeholder="Search files..."
          aria-label="Search files"
        />
        <FileList :files="filteredFiles" :selected-path="selectedPath" @select="selectFile" />
      </aside>
      <CodeViewer :file="selectedFile" />
    </div>
  </main>
</template>
```

`v-model` 对普通文本输入近似等价于绑定 value 并监听 input 事件，再把输入值写回 keyword。`@select="selectFile"` 把函数交给事件监听器；子组件发出路径时 Vue 调用它。`:selected-path` 对应子组件的 camelCase `selectedPath` prop。

### 2.4 Step 3 — Display source safely

**新建 `src/components/CodeViewer.vue`（临时最小实现，2.5 会扩展）**：

```vue
<script setup lang="ts">
import type { SourceFile } from '../types/project'
defineProps<{ file: SourceFile | undefined }>()
</script>
<template>
  <pre v-if="file"><code>{{ file.content }}</code></pre>
  <p v-else>No file selected</p>
</template>
```

打开 Vue fixture 文件。如果源码包含 `<template>`，页面应该显示字符而不是把它当成 HTML 元素渲染。因为文本插值会转义 HTML。**禁止使用 v-html 直接显示导入的源码。** `pre` 或 `white-space: pre` 保留原来的空白与换行。

**Checkpoint 2A.** 点击文件、搜索 `VUE`、输入不存在的路径。验证代码和高亮选择同步、大小写不敏感、搜索空状态正确。现在已经完成主要数据流。

```text
用户点击 → FileList.emit('select', path) → App.selectFile(path)
                                            ↓
                                      selectedPath.value
                                   ↙                      ↘
                       FileList.selectedPath           computed(selectedFile)
                                                             ↓
                                                       CodeViewer.file
```

### 2.5 Step 4 — Introduce syntax highlighting as a service

Shiki 使用语法规则把代码拆成带颜色信息的 token。它不是 VuCode 未来的 AST 依赖分析器，不能仅凭 token 颜色推断 import 的真实目标。Vue 文件需要识别不同的脚本与模板语法，使用 Shiki Web Bundle。

```bash
pnpm add shiki
```

已有依赖不重复安装。**新建或修改 `src/services/syntaxHighlighter.ts`（完整）**：

```ts
import { codeToTokens } from 'shiki/bundle/web'
import type { SourceFile } from '../types/project'

type SupportedLanguage =
  | 'vue'
  | 'typescript'
  | 'javascript'
  | 'css'
  | 'json'
  | 'html'
  | 'markdown'
  | 'jsx'
  | 'tsx'
  | 'text'
const languageMap: Partial<Record<string, SupportedLanguage>> = {
  vue: 'vue',
  ts: 'typescript',
  js: 'javascript',
  css: 'css',
  json: 'json',
  html: 'html',
  md: 'markdown',
  jsx: 'jsx',
  tsx: 'tsx',
}
const THEME = 'catppuccin-mocha'
export interface CodeToken {
  content: string
  color?: string
}

export function getFileLanguage(path: string): SupportedLanguage {
  const extension = path.split('.').pop()?.toLowerCase() ?? ''
  return Object.hasOwn(languageMap, extension) ? (languageMap[extension] ?? 'text') : 'text'
}
export async function highlightFile(file: SourceFile): Promise<CodeToken[][]> {
  const { tokens } = await codeToTokens(file.content.replace(/\r\n?/g, '\n'), {
    lang: getFileLanguage(file.path),
    theme: THEME,
  })
  return tokens
}
```

若 TS lib 尚不支持 `Object.hasOwn`，使用 `Object.prototype.hasOwnProperty.call(languageMap, extension)`，不必为了这一行升级配置。`Partial<Record<string, SupportedLanguage>>` 允许不存在的键，`color?: string` 表示可选颜色。语言映射负责选择规则；`codeToTokens` 是异步 API，返回 Promise；二维数组外层为行，内层为 token。普通文本回退用 `text`。Catppuccin Mocha 是教材建议的较明亮主题，不代表当前工作区已采用它；可选择 Shiki 支持的其他主题。

服务不依赖 Vue。它只接收文件数据、返回高亮结果，今后可复用到别的组件。

**替换 `src/components/CodeViewer.vue` 的 script 和 template（保留或采用 Appendix A 样式）**：

```vue
<script setup lang="ts">
import { computed, shallowRef, watch } from 'vue'
import type { SourceFile } from '../types/project'
import { highlightFile, getFileLanguage, type CodeToken } from '../services/syntaxHighlighter'

const props = defineProps<{ file: SourceFile | undefined }>()
const plainLines = computed<CodeToken[][]>(
  () => props.file?.content.split(/\r\n?|\n/).map((content) => [{ content }]) ?? [],
)
const highlightedLines = shallowRef<CodeToken[][] | null>(null)
const lines = computed(() => highlightedLines.value ?? plainLines.value)
const language = computed(() => (props.file ? getFileLanguage(props.file.path) : 'text'))

watch(
  () => props.file,
  async (file, _, onCleanup) => {
    highlightedLines.value = null
    if (!file) return
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    try {
      const tokens = await highlightFile(file)
      if (!cancelled) highlightedLines.value = tokens
    } catch (error) {
      if (!cancelled) console.warn('Syntax highlighting failed:', error)
    }
  },
  { immediate: true },
)
</script>
<template>
  <section class="code-viewer">
    <template v-if="file">
      <header class="viewer-header">
        <span class="file-path">{{ file.path }}</span>
        <div class="viewer-meta">
          <span>{{ language }}</span
          ><span>{{ lines.length }} lines</span>
        </div>
      </header>
      <div class="code-body">
        <div v-for="(line, index) in lines" :key="index" class="code-line">
          <span class="line-number" aria-hidden="true">{{ index + 1 }}</span>
          <code class="line-content"
            ><span
              v-for="(token, tokenIndex) in line"
              :key="tokenIndex"
              :style="{ color: token.color }"
              >{{ token.content }}</span
            ></code
          >
        </div>
      </div>
    </template>
    <div v-else class="empty-state">No file selected</div>
  </section>
</template>
```

**理解异步：** `watch` 监听 getter `() => props.file`，当 prop 引用发生变化时执行；`immediate` 在初始化时也执行一次。`shallowRef` 只需要追踪 `.value` 整体替换，不需要将几千个 token 深度代理。`onCleanup` 先注册失效标记，当下一次 watcher 执行或停止时旧任务被标为失效。它不取消 Shiki 底层计算，只阻止过期结果覆盖新界面。

假设 A 的高亮需要 300 ms，B 只需 50 ms。先选择 A 再选择 B；B 可能先完成。没有失效标记时 A 最后返回会把 B 的界面覆盖掉。这个错误叫竞态（race condition）。我们把纯文本作为立即可显示的回退，避免异步计算让页面空白。

| API         | 适用场景                           | 本实验用途                         |
| ----------- | ---------------------------------- | ---------------------------------- |
| ref         | 独立可修改状态                     | selectedPath、keyword              |
| computed    | 同步派生、纯计算                   | selectedFile、filteredFiles、lines |
| watch       | 明确数据源的副作用                 | 异步高亮                           |
| watchEffect | 自动追踪同步读取的依赖、执行副作用 | 临时日志练习                       |
| shallowRef  | 大数据整体替换                     | 高亮 token                         |

`watchEffect(() => console.log(selectedPath.value, keyword.value))` 默认立即执行，之后任何同步读到的响应式依赖变化都可能重跑；watch 默认不立即执行且只追踪指定数据源。不要用 watch 同步维护 filteredFiles；也不要在 computed getter 中发起异步高亮请求。渲染更新通常会被 Vue 批处理，若必须读取更新后的 DOM，使用 `await nextTick()`。

### 2.6 Step 5 — Establish the visual system

到目前为止，我们构建了功能，接下来集中管理视觉规则。设计令牌（Design Token）是一个具有语义的可复用值，例如 `--color-text-muted`。组件使用 `var(--color-text-muted)`，而不是重复硬编码颜色。CSS 自定义属性可跨 scoped 组件继承；scoped 主要限制选择器作用范围，不等于 Shadow DOM。

```bash
pnpm add @fontsource/dm-serif-text @fontsource/im-fell-english @fontsource-variable/jetbrains-mono
```

**修改 `src/main.ts`：** 在原有 imports 中增加下列 CSS 导入，保留 Vue、Router、Pinia 初始化；若尚未安装或创建 Router/Pinia，可保持 Lab 01 最小 main.ts，后续正式引入。

```ts
import '@fontsource/dm-serif-text/400.css'
import '@fontsource/im-fell-english/400.css'
import '@fontsource/im-fell-english/400-italic.css'
import '@fontsource-variable/jetbrains-mono'
import './assets/styles/global.css'
```

这些是副作用导入，Vite 将字体与样式作为构建资源处理。仅导入字体不会改变 DOM 的 font-family。

**具体操作：**

1. 创建 `src/assets/styles/tokens.css` 与 `global.css`，使用 Appendix A 的参考代码。如果存在 `token.css`，重命名为 `tokens.css`，确保 global.css 的 `@import` 正确。
2. 将 App.vue、AppHeader.vue、FileList.vue、CodeViewer.vue 的样式替换为 Appendix A 对应部分。不要删除已有的 script/template。
3. AppHeader 的 `h1` 和 `p` 增加类名 `brand-title`、`brand-tagline`（或者将附录选择器对应改为 h1、p）。
4. 统一标题 DM Serif Text、副标题 IM Fell English Italic、正文与代码 JetBrains Mono。教材采用副标题 24px、代码 14px、行高 26px；保留深色中性背景。

```text
main.ts → font-face CSS + global.css → tokens.css
                                       ↓ CSS 继承
               AppHeader / FileList / CodeViewer / App
syntaxHighlighter.ts → Shiki theme → token.color → span inline style
```

Shiki 的代码颜色来自 JS token，而不是普通 CSS 变量，因此调整 `THEME` 可改变高亮；不要对整个代码容器使用 brightness 滤镜。视觉示意与主题真实颜色以本地渲染为准。

### 2.7 Checkpoint 2C — Current project baseline

本实验结束时目录应与前言近似。已有工程先做以下验证，未通过只修必要问题，不重复生成：

- [ ] 默认打开入口文件；点击任意文件，源码与选中样式同步。
- [ ] 大小写不敏感搜索，零匹配显示提示，清空输入恢复全列表。
- [ ] CSS 文件名与 import 对应；在浏览器 DevTools 的 Computed / Rendered Fonts 中验证三字体实际加载。
- [ ] Vue/TS/CSS 语法高亮；源文本缩进与行号正确；快速切换文件不会显示旧文件。
- [ ] 临时将 highlightFile 改为抛出 Error，验证普通源码回退，随后撤销试验。
- [ ] `pnpm type-check`、`pnpm build`（使用实际脚本）没有错误，Console 没有影响功能的错误。

**Questions.** 画出点击一个文件的完整数据流。解释两个兄弟组件为什么不需要直接 import 对方。解释 computed 与 watch 区别，以及为什么 `onCleanup` 不等于中止任务。自己修改搜索逻辑让前后空白被忽略（`keyword.value.trim()`）。

**Submission.** 当前进度已完成的读者从这里开始提交。可使用 `feat: revamp workspace UI with design tokens and syntax highlighting`；若此前已有该提交，仅提交本次细节修改：`refactor(ui): refine typography and syntax highlighting`。下一章才开始真正新增文件树。

---

<a id="lab03"></a>

# Lab 03 — Recursive File Explorer and Component Contracts

**问题：如何将八条平面路径转换成任意层级的目录树，并保持源码联动？**

本章是当前 VuCode 的下一项开发任务。保留 CodeViewer、fixtureLoader、高亮和字体系统。新增文件类型筛选、搜索组件、递归树与目录折叠；不引入 Router 的新用法或 Store。

### 3.1 Reading

[组件 v-model](https://cn.vuejs.org/guide/components/v-model.html)（基本用法与底层机制）；[Props](https://cn.vuejs.org/guide/components/props.html)（单向数据流）；[组件事件](https://cn.vuejs.org/guide/components/events.html)（事件不冒泡）；[递归组件与 SFC](https://cn.vuejs.org/api/sfc-script-setup.html)（递归组件）；[插槽](https://cn.vuejs.org/guide/components/slots.html)（默认/具名）；[Provide/Inject](https://cn.vuejs.org/guide/components/provide-inject.html)（prop drilling）。后二者先理解，不强制使用。

### 3.2 Step 1 — Design a tree data model

输入是 SourceFile[]，路径例如 `src/components/Editor.vue`。树必须把共享前缀合并成目录，而不是给每个文件重复创建 `src`。文件节点是叶子，目录节点包含子节点。TypeScript 的可辨识联合（discriminated union）用 `kind` 让编译器在 if/else 中判断当前是哪一种对象。

**追加到 `src/types/project.ts`**：

```ts
export type FileTreeNode =
  | { kind: 'file'; name: string; path: string }
  | { kind: 'directory'; name: string; path: string; children: FileTreeNode[] }
```

注意这里的类型 FileTreeNode 与后面同名 Vue 组件是两个不同概念。我们使用别名导入避免读者混淆。

**新建 `src/utils/treeBuilder.ts`（完整）**：

```ts
import type { FileTreeNode, SourceFile } from '../types/project'

type Directory = Extract<FileTreeNode, { kind: 'directory' }>
export function buildFileTree(files: SourceFile[]): FileTreeNode[] {
  const roots: FileTreeNode[] = []
  const directories = new Map<string, Directory>()
  const seenFiles = new Set<string>()
  for (const file of files) {
    const parts = file.path.split('/')
    const name = parts.pop()
    if (!name || parts.some((part) => !part || part === '.' || part === '..')) continue
    if (name === '.' || name === '..' || seenFiles.has(file.path)) continue
    seenFiles.add(file.path)
    let siblings = roots
    let directoryPath = ''
    for (const part of parts) {
      directoryPath = directoryPath ? `${directoryPath}/${part}` : part
      let directory = directories.get(directoryPath)
      if (!directory) {
        directory = { kind: 'directory', name: part, path: directoryPath, children: [] }
        directories.set(directoryPath, directory)
        siblings.push(directory)
      }
      siblings = directory.children
    }
    siblings.push({ kind: 'file', name, path: file.path })
  }
  function sortNodes(nodes: FileTreeNode[]) {
    nodes.sort((a, b) =>
      a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'directory' ? -1 : 1,
    )
    for (const node of nodes) if (node.kind === 'directory') sortNodes(node.children)
  }
  sortNodes(roots)
  return roots
}
```

`Map` 按完整目录路径保存已创建目录；`Set` 保存已经处理的文件路径；`Extract` 从联合类型中选出目录分支。`siblings` 指向当前层的数组；每进入一层目录，就把它更新为 `directory.children`。每个目录只创建一次；函数不修改输入 files。目录排序时递归进入 children，直到没有目录可处理。合法路径唯一性由 loader 保证，极端目录/文件同名冲突应由导入器诊断，本函数不实现完整文件系统。

**手工推演**（写在实验记录）：处理 `src/main.ts` 后 roots 长什么样？再处理 `src/components/Editor.vue` 时，哪些目录复用，哪些新建？如果输入为空，返回什么？

### 3.3 Step 2 — Extract the search controls

组件的 `v-model` 与 HTML input 的 v-model 不完全一样。父组件 `v-model="keyword"` 向子组件传递 `modelValue` 并监听 `update:modelValue`，由子组件发出事件而不是修改 prop。Vue 3.4+ 的 `defineModel` 是该模式的编译器宏。

**新建 `src/components/SearchBar.vue`（完整，使用现有 Design Tokens）**：

```vue
<script setup lang="ts">
const keyword = defineModel<string>({ required: true })
const extension = defineModel<string>('extension', { required: true })
</script>
<template>
  <div class="search-bar">
    <input v-model="keyword" placeholder="Search files..." aria-label="Search files" />
    <div class="search-options">
      <select v-model="extension" aria-label="File type">
        <option value="all">All types</option>
        <option
          v-for="ext in ['vue', 'ts', 'js', 'css', 'json', 'html', 'md', 'tsx', 'jsx']"
          :key="ext"
          :value="ext"
        >
          {{ ext.toUpperCase() }}
        </option>
      </select>
      <button
        type="button"
        @click="
          keyword = ''
          extension = 'all'
        "
      >
        Clear
      </button>
    </div>
  </div>
</template>
<style scoped>
.search-bar {
  display: grid;
  gap: var(--space-2);
  margin-bottom: var(--space-5);
}
.search-options {
  display: flex;
  gap: var(--space-2);
}
input,
select,
button {
  min-width: 0;
  padding: var(--space-2) var(--space-3);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
input {
  width: 100%;
}
select {
  flex: 1;
}
button:hover {
  background: var(--color-hover);
}
</style>
```

若使用 Vue 3.3 或更早版本，改为显式 `defineProps`/`defineEmits` 和 computed getter/setter；不要混用两个版本的宏。教材主线采用当前 Vue 3.4+。

### 3.4 Step 3 — Implement a recursive component

**新建 `src/components/FileTreeNode.vue`（完整）**：

```vue
<script setup lang="ts">
import type { FileTreeNode as TreeNode } from '../types/project'
defineProps<{
  node: TreeNode
  selectedPath: string
  expandedPaths: string[]
  forceExpanded: boolean
}>()
const emit = defineEmits<{ select: [path: string]; toggle: [path: string] }>()
</script>
<template>
  <li>
    <template v-if="node.kind === 'directory'">
      <button
        type="button"
        class="tree-row"
        :aria-expanded="forceExpanded || expandedPaths.includes(node.path)"
        @click="emit('toggle', node.path)"
      >
        {{ forceExpanded || expandedPaths.includes(node.path) ? '▾' : '▸' }} {{ node.name }}
      </button>
      <ul v-if="forceExpanded || expandedPaths.includes(node.path)">
        <FileTreeNode
          v-for="child in node.children"
          :key="child.path"
          :node="child"
          :selected-path="selectedPath"
          :expanded-paths="expandedPaths"
          :force-expanded="forceExpanded"
          @select="emit('select', $event)"
          @toggle="emit('toggle', $event)"
        />
      </ul>
    </template>
    <button
      v-else
      type="button"
      class="tree-row file-row"
      :class="{ active: node.path === selectedPath }"
      :aria-current="node.path === selectedPath ? 'true' : undefined"
      :title="node.path"
      @click="emit('select', node.path)"
    >
      {{ node.name }}
    </button>
  </li>
</template>
<style scoped>
li {
  list-style: none;
}
ul {
  list-style: none;
  margin: 0;
  padding-left: var(--space-4);
}
.tree-row {
  width: 100%;
  border: 0;
  border-radius: var(--radius-sm);
  background: transparent;
  padding: var(--space-2);
  text-align: left;
  overflow-wrap: anywhere;
}
.tree-row:hover {
  background: var(--color-hover);
}
.tree-row.active {
  color: var(--color-selected-text);
  background: var(--color-selected-bg);
}
.file-row {
  padding-left: var(--space-3);
}
</style>
```

本例不需要在脚本中访问 props，因此只调用 defineProps，模板直接使用 prop 名。SFC 可以通过文件名隐式引用自身 `<FileTreeNode>`。递归终止条件是 file 节点，没有 children。`$event` 是当前组件事件携带的路径。每一层必须显式转发 select 和 toggle；否则深层节点的事件无法到达外层。

**新建 `src/components/FileTree.vue`（完整）**：

```vue
<script setup lang="ts">
import type { FileTreeNode as TreeNode } from '../types/project'
import FileTreeNode from './FileTreeNode.vue'
defineProps<{
  nodes: TreeNode[]
  selectedPath: string
  expandedPaths: string[]
  forceExpanded: boolean
  matchedCount: number
  totalCount: number
}>()
const emit = defineEmits<{ select: [path: string]; toggle: [path: string] }>()
</script>
<template>
  <section>
    <header class="tree-header">
      <h2>Project Files</h2>
      <span>{{ matchedCount }} / {{ totalCount }}</span>
    </header>
    <ul class="tree-root">
      <FileTreeNode
        v-for="node in nodes"
        :key="node.path"
        :node="node"
        :selected-path="selectedPath"
        :expanded-paths="expandedPaths"
        :force-expanded="forceExpanded"
        @select="emit('select', $event)"
        @toggle="emit('toggle', $event)"
      />
    </ul>
    <p v-if="nodes.length === 0" class="empty">No matching files.</p>
  </section>
</template>
<style scoped>
.tree-header {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
.tree-header h2 {
  font-size: inherit;
  font-weight: var(--weight-medium);
  text-transform: uppercase;
}
.tree-root {
  list-style: none;
  margin: 0;
  padding: 0;
}
.empty {
  color: var(--color-text-muted);
}
</style>
```

### 3.5 Step 4 — Integrate without changing the code viewer

**修改 `src/App.vue`：** 删除 FileList 的 import，增加下面三行：

```ts
import SearchBar from './components/SearchBar.vue'
import FileTree from './components/FileTree.vue'
import { buildFileTree } from './utils/treeBuilder'
```

保留 demoProject、selectedPath、selectedFile 和 selectFile；在 keyword 后增加：

```ts
const extension = ref('all')
const expandedPaths = ref<string[]>(['src'])
const isFiltering = computed(() => keyword.value.trim() !== '' || extension.value !== 'all')
```

替换原 `filteredFiles` 为：

```ts
const filteredFiles = computed(() =>
  demoProject.files.filter(({ path }) => {
    const lower = path.toLowerCase()
    return (
      lower.includes(keyword.value.trim().toLowerCase()) &&
      (extension.value === 'all' || lower.endsWith(`.${extension.value}`))
    )
  }),
)
const tree = computed(() => buildFileTree(filteredFiles.value))
function toggleDirectory(path: string) {
  if (isFiltering.value) return
  expandedPaths.value = expandedPaths.value.includes(path)
    ? expandedPaths.value.filter((value) => value !== path)
    : [...expandedPaths.value, path]
}
```

在模板中将 `<aside class="sidebar">` 内部原 input 和 FileList 替换为：

```vue
<SearchBar v-model="keyword" v-model:extension="extension" />
<FileTree
  :nodes="tree"
  :selected-path="selectedPath"
  :expanded-paths="expandedPaths"
  :force-expanded="isFiltering"
  :matched-count="filteredFiles.length"
  :total-count="demoProject.files.length"
  @select="selectFile"
  @toggle="toggleDirectory"
/>
```

为什么先筛选文件再构造树？这样只有匹配文件及其祖先目录存在，搜索结果不会被其他空目录干扰。搜索期间强制展开匹配目录，清空搜索后恢复之前的折叠状态。当前选择仍保留，不因搜索消失。可进一步在目录按钮加 `:disabled="forceExpanded"`，向用户明确搜索期间不会手动折叠。

检查所有组件引用，确认 FileList 已无消费者，再用 `git rm src/components/FileList.vue` 或 IDE 删除，不保留两套浏览器。App.vue 旧的 `.search-input` CSS 此时已不再使用，删除相关规则，保留 workspace 样式。

### 3.6 Architecture and checkpoint

```text
App.vue: keyword, extension, selectedPath, expandedPaths
  ├── SearchBar  v-model ↔ keyword / extension
  ├── computed(filteredFiles) → buildFileTree → tree
  │      └── FileTree → FileTreeNode → FileTreeNode ...
  │                        select / toggle 逐层转发 → App
  └── computed(selectedFile) → CodeViewer (不修改)
```

**Checkpoint 3.** `src` 可折叠，components/stores/utils 可独立展开；选择深层文件，源码更新；搜索 `editor` 自动展开祖先；选择 TS 筛选，Vue 文件消失；清空恢复。增加两条不同目录下同名文件测试，确保不以 name 当作 key。验证空项目、无匹配结果。

**Exercise.** 不借助 AI 写出 FileTreeNode 的 select 事件从最深层到 App 的调用过程。尝试删除某层的 `@select`，预测、运行、恢复。用一句话说明 treeBuilder 与 FileTree 的区别。试验将 SearchBar 的一个 v-model 用显式 props+emit 改写（可在独立小组件完成）。

Slot 用于让父组件提供可插入的内容；Provide/Inject 可以让深层组件取得祖先提供的值，但不必为本实验简单树的两个事件引入隐式依赖。以后深度和接口复杂时再评估。

**Submission.** 运行类型检查与构建，保存递归树截图；`feat: implement recursive file explorer and filters`。

---

<a id="lab04"></a>

# Lab 04 — Routing: Let the URL Own the Selection

**问题：怎样把单一页面扩展为 SPA，并允许用户复制一个链接直接打开特定源码文件？**

### 4.1 Reading and mental model

[Vue Router 入门](https://router.vuejs.org/zh/guide/)（RouterLink、RouterView）；[编程式导航](https://router.vuejs.org/zh/guide/essentials/navigation.html)（push/replace）；[组合式 API](https://router.vuejs.org/zh/guide/advanced/composition-api.html)（useRoute/useRouter）；[历史模式](https://router.vuejs.org/zh/guide/essentials/history-mode.html)（hash 与 history）。

SPA 可以在同一个 HTML 文档中切换页面组件。RouterView 根据当前 URL 渲染匹配的页面。`useRoute()` 读取当前路由；`useRouter()` 获取用于导航的 router。`params` 表示路径模式中的参数，`query` 表示问号后的参数。本应用使用 `/#/explorer?file=src%2Fmain.ts`。URL 只记录路径而非源码。

普通 history 模式刷新子路径需要服务器 fallback；GitHub Pages 是静态站点，第一版用 hash 模式，避免服务器必须认识每个前端路由。`BASE_URL` 随 Vite base 配置变化。

### 4.2 Step 1 — Move the workspace into a page

确认已安装 Router；若没有，`pnpm add vue-router`。创建 `src/pages/`。将 Lab 03 的 App.vue 复制为 `src/pages/ExplorerPage.vue`。其相对 import 都要上移一级：`./components/...` 变为 `../components/...`；`./services/...` 变为 `../services/...`，`./utils/...` 同理。

ExplorerPage 的模板：删除 AppHeader 及外部 `<main class="app">`，将根元素改为 `<section class="explorer-page">`，保留 project-info、workspace、sidebar、SearchBar、FileTree、CodeViewer。删除 AppHeader import，删除 `.app` 的样式及媒体查询中的 `.app` 规则。App 壳负责全局头部和宽度。

**新建 `src/pages/HomePage.vue`（完整）**：

```vue
<template>
  <section>
    <h2>Explore a codebase</h2>
    <p>Browse the built-in example project and inspect its source.</p>
    <RouterLink to="/explorer">Open example project</RouterLink>
  </section>
</template>
```

**新建 `src/pages/AboutPage.vue`（完整）**：

```vue
<template>
  <section>
    <h2>About VuCode</h2>
    <p>VuCode displays source files as text. It does not execute imported projects.</p>
  </section>
</template>
```

**替换 `src/router/index.ts`（完整）**：

```ts
import { createRouter, createWebHashHistory } from 'vue-router'
import HomePage from '../pages/HomePage.vue'
import ExplorerPage from '../pages/ExplorerPage.vue'
import AboutPage from '../pages/AboutPage.vue'
export default createRouter({
  history: createWebHashHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', name: 'home', component: HomePage },
    { path: '/explorer', name: 'explorer', component: ExplorerPage },
    { path: '/about', name: 'about', component: AboutPage },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
```

**替换 `src/App.vue`（完整）**：

```vue
<script setup lang="ts">
import AppHeader from './components/AppHeader.vue'
</script>
<template>
  <main class="app">
    <AppHeader title="VuCode" description="Explore and understand your codebase." />
    <nav aria-label="Main navigation">
      <RouterLink to="/">Home</RouterLink>
      <RouterLink to="/explorer">Explorer</RouterLink>
      <RouterLink to="/about">About</RouterLink>
    </nav>
    <RouterView />
  </main>
</template>
<style scoped>
.app {
  max-width: var(--layout-max-width);
  margin: 0 auto;
  padding: 0 var(--space-6);
}
nav {
  display: flex;
  gap: var(--space-4);
  padding: var(--space-4) 0;
  border-bottom: 1px solid var(--color-border);
}
nav a {
  color: var(--color-text-muted);
  text-decoration: none;
}
nav a.router-link-exact-active {
  color: var(--color-primary);
}
@media (max-width: 768px) {
  .app {
    padding: 0 var(--space-4);
  }
}
</style>
```

确认 `main.ts` 包含 `import router from './router'`，且 mount 前有 `app.use(router)`。Pinia 注册保持原样（若无则 Lab 05 再加）。RouterLink/RouterView 在安装插件后全局可用。

**Checkpoint 4A.** 三个页面可导航、刷新不报 404、未知路由回到 Home。此时选中文件仍由 ExplorerPage 的 ref 管理，下一步迁移。

### 4.3 Step 2 — Replace selectedPath with URL-derived state

**修改 `src/pages/ExplorerPage.vue`：** 增加 `import { useRoute, useRouter } from 'vue-router'`，在 script 中创建 `const route = useRoute()` 与 `const router = useRouter()`。删除旧 `selectedPath = ref(...)`，替换为下列代码；保留 selectedFile 的 computed 不变。

```ts
const defaultPath = computed(
  () =>
    demoProject.files.find((file) => file.path === demoProject.entry)?.path ??
    demoProject.files[0]?.path ??
    '',
)
const selectedPath = computed(() => {
  const value = route.query.file
  if (typeof value !== 'string') return defaultPath.value
  return demoProject.files.some((file) => file.path === value) ? value : defaultPath.value
})
```

将 selectFile 函数替换为：

```ts
function selectFile(path: string) {
  if (!demoProject.files.some((file) => file.path === path)) return
  if (route.query.file === path) return
  void router.push({ name: 'explorer', query: { ...route.query, file: path } })
}
```

`route.query.file` 的类型可能是 string、null、array 或 undefined。不能强制断言成 string 逃过错误。无效路径回退默认文件；这时 URL 可能仍保留原来的非法值，这是教材选定的行为（可加提示）。`push` 创建历史记录，浏览器后退能恢复上一选择；`replace` 不新增历史记录，适合系统纠正非法 URL。这里使用 void 表示不等待导航结果，若后续配置守卫等需进一步处理导航错误。

URL 是选择的唯一可写来源，`selectedPath` 只是合法化后的派生值，不要再保存一个 `ref` 或让 Store 维护另一份 selectedPath。代码查看器依然接收 selectedFile，不知道路由的存在。

**Checkpoint 4B.** 连续点三个文件、点击浏览器后退和前进，代码内容同步变化；复制有效文件链接至新标签页可定位示例文件；输入 `?file=not-found` 或重复 file query 时页面安全回退。临时在选中一个深层文件时关闭目录，不影响当前源码。说明本地导入项目并不会因为 URL 含路径就跨刷新恢复（Lab 06 后依然如此）。

```text
main.ts → Router installation → router/index.ts
App.vue → RouterView → ExplorerPage
FileTree select → router.push → route.query.file → selectedPath → selectedFile → CodeViewer
```

**Exercise.** 将某次导航改为 replace 并观察浏览器后退差异；撤销或记录选择。为什么不让 FileTree 自己调用 router？因为它是通用展示组件，父页面有导航决策权。

**Submission.** `feat: introduce application routing and URL-based file selection`。

---

<a id="lab05"></a>

# Lab 05 — Shared State with Pinia

**问题：当用户在 Home、Explorer 间切换时，如何保留同一个项目，而不重新加载一份数据？**

### 5.1 Reading

[Pinia 开始](https://pinia.vuejs.org/zh/getting-started.html)；[定义 Store](https://pinia.vuejs.org/zh/core-concepts.html)（Setup Store、使用 Store、解构）；[State](https://pinia.vuejs.org/zh/core-concepts/state.html)、[Getter](https://pinia.vuejs.org/zh/core-concepts/getters.html)、[Action](https://pinia.vuejs.org/zh/core-concepts/actions.html)。

在 Lab 04 中，离开 ExplorerPage 时，该页面的组件实例可能被卸载。页面内部的 ref 随实例消失。普通模块变量可以共享，但 Pinia 提供了清晰的 Store 接口、响应式集成及调试能力。同一应用的同一 Pinia 实例中，组件调用同一 Store 得到共享状态。Store 不等于数据库，刷新后通常重新初始化。

### 5.2 Step 1 — Decide state ownership

| 数据                          | 所有者        | 原因                  |
| ----------------------------- | ------------- | --------------------- |
| 当前项目                      | project Store | Home 与 Explorer 共用 |
| files、fileCount、filesByPath | Store getter  | 可由项目计算          |
| 选中文件路径                  | URL query     | 可导航、可复制链接    |
| 搜索词、扩展名、展开目录      | ExplorerPage  | 页面局部交互          |
| 高亮结果                      | CodeViewer    | 只服务于显示          |

不把所有变量都搬进 Pinia。状态应由需要协调它的最小范围拥有。

### 5.3 Step 2 — Create a Setup Store

确认已安装 Pinia，若没有：`pnpm add pinia`。在 main.ts 中 import createPinia，并在 mount 前调用 `app.use(createPinia())`（仅一次，若已有则保留）。

**新建 `src/stores/project.ts`（完整）**：

```ts
import { defineStore } from 'pinia'
import { computed, shallowRef } from 'vue'
import type { SourceFile, SourceProject } from '../types/project'
import { loadFixtureProject } from '../services/fixtureLoader'

export const useProjectStore = defineStore('project', () => {
  const project = shallowRef<SourceProject | null>(loadFixtureProject())
  const projectName = computed(() => project.value?.name ?? 'No project')
  const files = computed<SourceFile[]>(() => project.value?.files ?? [])
  const fileCount = computed(() => files.value.length)
  const filesByPath = computed(() => new Map(files.value.map((file) => [file.path, file] as const)))

  function loadProject(next: SourceProject) {
    project.value = next
  }
  function clearProject() {
    project.value = null
  }
  function resetExample() {
    loadProject(loadFixtureProject())
  }

  return {
    project,
    projectName,
    files,
    fileCount,
    filesByPath,
    loadProject,
    clearProject,
    resetExample,
  }
})
```

`defineStore` 的第一个参数是唯一 ID，第二个参数是 setup 函数。这里 ref/shallowRef 是 state，computed 是 getter，普通函数是 action。Map 允许用完整路径查找对象，比每次 find 更容易复用；`as const` 让 `[file.path, file]` 被推断为二元元组。

使用 shallowRef 是因为项目数据作为只读快照使用，导入新项目时整体替换，不在 Store 内原地修改某个文件。未来若实现编辑器，需要重新评估响应式策略。不要对 Store 的 project.files 使用 push 或修改 content，保持数据契约。

### 5.4 Step 3 — Migrate ExplorerPage

**修改 `src/pages/ExplorerPage.vue`：** 删除 `loadFixtureProject` 的 import 及 `const demoProject = ...`。增加：

```ts
import { useProjectStore } from '../stores/project'
import { storeToRefs } from 'pinia'
const store = useProjectStore()
const { project, files, fileCount, filesByPath, projectName } = storeToRefs(store)
```

Pinia Store 本身是响应式对象，直接 `const { files } = store` 可能取出当前值而丢失响应式连接。storeToRefs 返回与 Store 关联的 ref。action 可以直接调用 `store.clearProject()`，也可直接解构。

将 Lab 04 的 defaultPath、selectedPath、selectedFile、selectFile 全部替换为以下代码：

```ts
const defaultPath = computed(() => {
  const entry = project.value?.entry
  return (entry && filesByPath.value.has(entry) ? entry : files.value[0]?.path) ?? ''
})
const selectedPath = computed(() => {
  const value = route.query.file
  return typeof value === 'string' && filesByPath.value.has(value) ? value : defaultPath.value
})
const selectedFile = computed(() => filesByPath.value.get(selectedPath.value))
function selectFile(path: string) {
  if (!filesByPath.value.has(path) || route.query.file === path) return
  void router.push({ name: 'explorer', query: { ...route.query, file: path } })
}
```

原 filteredFiles 改为 `files.value.filter(...)`（保留匹配函数）；tree、expandedPaths、keyword、extension 和 toggleDirectory 不变。模板项目名改为 `{{ projectName }}`、入口改为 `{{ project?.entry ?? 'Unknown' }}`、总文件数改为 `:total-count="fileCount"`。模板自动解包 ref，所以不写 `.value`。CodeViewer 接口不变。

在 project-info 中添加两个按钮（之后 Lab 06 会替换加载按钮）：

```vue
<button type="button" @click="store.resetExample()">Load example</button>
<button type="button" @click="store.clearProject()">Clear project</button>
```

无项目时保留空树及 CodeViewer 空状态，避免整个页面崩溃。清空时 URL 中的旧路径可能仍在，但 selectedPath 合法化后为空；Lab 06 在项目替换时一并清理 query。

### 5.5 Step 4 — Demonstrate cross-page sharing

**替换 `src/pages/HomePage.vue`（完整）**：

```vue
<script setup lang="ts">
import { useProjectStore } from '../stores/project'
const store = useProjectStore()
</script>
<template>
  <section>
    <h2>Explore a codebase</h2>
    <p>{{ store.projectName }} · {{ store.fileCount }} files</p>
    <RouterLink to="/explorer">Open workspace</RouterLink>
  </section>
</template>
```

```text
main.ts installs Pinia
              ↓
HomePage ──→ useProjectStore ←── ExplorerPage
                     │                │
              project → files       route.query.file
                     └──────→ filesByPath → selectedFile → CodeViewer
```

**Checkpoint 5.** 在 Explorer 清空项目，去 Home 确认显示 0 files，回到 Explorer 确认没有偷偷恢复 fixtures；点击 Load example 再观察 Home。刷新网页会重新初始化示例项目，这不是 Store 失效，而是内存状态生命周期结束。用 Vue DevTools（如已安装）观察 project state 与 getters。

**Exercise.** 对比 `store.fileCount`、`storeToRefs(store).fileCount` 与直接解构的普通值。解释为什么 `keyword` 仍然不应放在 project Store。尝试在 Home 增加入口显示，不能另行调用 loader。

**Submission.** `refactor: centralize shared project state with Pinia`。

---

<a id="lab06"></a>

# Lab 06 — Asynchronous Local Project Import

**问题：Vite 的 glob 只能加载构建时已知文件；怎样读取用户临时选择的真实项目？**

本实验建立从浏览器 File API 到 SourceProject 的完整处理链，并将异步交互流程封装成 composable。源码不上传、不执行，也不写入 localStorage。用户选择目录的授权不代表应用拥有对整个硬盘的读取权。

### 6.1 Reading and new concepts

[Vue 组合式函数](https://cn.vuejs.org/guide/reusability/composables.html)（什么是 composable、异步状态示例、约定）；[生命周期钩子](https://cn.vuejs.org/guide/essentials/lifecycle.html)（注册、卸载）；[MDN webkitdirectory](https://developer.mozilla.org/en-US/docs/Web/API/HTMLInputElement/webkitdirectory)；[Blob.text()](https://developer.mozilla.org/en-US/docs/Web/API/Blob/text)；[Promise.all](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Global_Objects/Promise/all)；[async function](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Reference/Statements/async_function)。

Promise 是未来某个结果的容器，可以 pending、fulfilled 或 rejected。`await` 等待 Promise 完成，并暂停当前 async 函数后续代码，不等于冻结浏览器整个线程。`try/catch/finally` 分别处理正常执行、错误、收尾。`Promise.all` 可以等待多个任务，但任一失败时会 reject，也不自动取消其他任务。Lab 02 的 Shiki 已经遇到过异步竞态。

Composable 是返回响应式状态或行为的函数（惯例名 useX），用于组织 Vue 响应式流程。普通 service 负责读取、转换数据，不需要 Vue。两次调用同一个 composable 通常创建独立 ref，除非显式共享状态。Store 则承担跨组件共享职责。

### 6.2 Step 1 — Extend the project contract

**修改 `src/types/project.ts`：** 将 `SourceProject.entry: string` 改为 `entry: string | null`。本地项目无法确认入口时使用 null，不能擅自假设每个项目都有 src/main.ts。Lab 05 的代码已经处理空入口；检查其它 entry 消费处。

创建新文件 `src/services/fileReader.ts`。先定义接口与边界，再实现读取。只接收用户选择得到的 File[]。过滤 `.git`、node_modules、dist 等目录、隐藏文件和常见敏感文件；仅允许指定扩展名；限制 500 个文件与总大小 10 MiB。过滤不能阻止浏览器在用户选择目录时先枚举文件，也不能保证普通源码不含秘密，用户仍需选择合适目录。

**完整文件：`src/services/fileReader.ts`**

```ts
import type { SourceFile, SourceProject } from '../types/project'

const ignoredDirectories = new Set(['node_modules', 'dist', 'build', 'coverage', 'vendor'])
const allowedExtensions = new Set(['vue', 'ts', 'js', 'tsx', 'jsx', 'css', 'json', 'html', 'md'])
const MAX_FILES = 500
const MAX_BYTES = 10 * 1024 * 1024
const sensitiveName =
  /(^|[._-])(secret(s)?|credential(s)?|password(s)?|private[._-]?key|token(s)?)([._-]|$)/i

export async function readLocalProject(
  input: File[],
  onProgress: (done: number, total: number) => void = () => {},
  isCancelled: () => boolean = () => false,
): Promise<SourceProject> {
  if (!input.length) throw new Error('No directory selected.')
  const root = input[0]?.webkitRelativePath.split('/')[0]
  if (!root || !input[0]?.webkitRelativePath.includes('/')) {
    throw new Error('Directory paths are not available in this browser.')
  }
  const candidates: { file: File; path: string }[] = []
  const seen = new Set<string>()
  let bytes = 0
  for (const file of input) {
    const parts = file.webkitRelativePath.replace(/\\/g, '/').split('/')
    if (parts.shift() !== root) throw new Error('Choose a single project directory.')
    if (parts.length === 0 || parts.some((part) => !part || part === '.' || part === '..')) continue
    const name = parts.at(-1) ?? ''
    if (parts.some((part) => part.startsWith('.'))) continue
    if (parts.slice(0, -1).some((part) => ignoredDirectories.has(part.toLowerCase()))) continue
    if (sensitiveName.test(name)) continue
    const extension = name.split('.').pop()?.toLowerCase() ?? ''
    if (!name.includes('.') || !allowedExtensions.has(extension)) continue
    const path = parts.join('/')
    if (seen.has(path)) throw new Error(`Duplicate path: ${path}`)
    seen.add(path)
    bytes += file.size
    candidates.push({ file, path })
    if (candidates.length > MAX_FILES || bytes > MAX_BYTES) {
      throw new Error('Project exceeds the 500-file / 10 MiB limit.')
    }
  }
  if (!candidates.length) throw new Error('No supported source files found.')
  const files: SourceFile[] = []
  onProgress(0, candidates.length)
  for (const { file, path } of candidates) {
    if (isCancelled()) throw new Error('Import cancelled.')
    const content = await file.text()
    if (isCancelled()) throw new Error('Import cancelled.')
    files.push({ path, content })
    onProgress(files.length, candidates.length)
  }
  files.sort((a, b) => a.path.localeCompare(b.path))
  return { name: root, entry: null, files }
}
```

如果较旧 TS lib 不支持 `parts.at(-1)`，使用 `parts[parts.length - 1]`。这里采用逐文件读取，便于显示进度与检查过期任务，避免一次并发所有文件。File.size 是字节数；File.text() 按 UTF-8 解码。没有改变原始文件。对不支持的扩展名直接跳过，后续增加格式需要同步修改 loader、筛选列表和高亮映射。

`webkitRelativePath` 通常包含用户所选根目录名称，例如 `my-project/src/App.vue`。我们移除第一段后存 `src/App.vue`，这样 fixture 和本地文件遵循同一契约。Loader 不解析 import，也不生成 TypeScript 文件。

### 6.3 Step 2 — Evolve the existing fixture loader

此前 `eager: true` 直接导入字符串。现在让示例加载也返回 Promise，统一异步导入入口。保留 `fixtureLoader.ts` 原名，避免为同一职责创建第二个文件（原计划曾建议 demoLoader，这里因实际项目已有更明确命名而保留）。

**替换 `src/services/fixtureLoader.ts`（完整）**：

```ts
import type { SourceProject } from '../types/project'
const FIXTURE_PREFIX = '../../fixtures/example-vue/'
const modules = import.meta.glob<string>(
  '../../fixtures/example-vue/src/**/*.{ts,js,vue,css,json,html,md,jsx,tsx}',
  { query: '?raw', import: 'default' },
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

现在 modules 的每个值是 `() => Promise<string>`。`map(async ...)` 返回 Promise 数组，Promise.all 才得到真正的文件数组。Vite 仍在构建时确定这些文件，不是运行时文件系统扫描。

**紧接着修改 `src/stores/project.ts`（必须同一步完成）：** 删除 fixtureLoader import；将 project 初始化改为 `shallowRef<SourceProject | null>(null)`；删除 `resetExample` 函数与 return 中的 resetExample。其它 getters 和 actions 不变。项目不再隐式同步加载，示例由用户按钮明确触发；因此刷新后初始状态是空项目（如需自动加载，可按下面可选练习处理）。

增加一个用于区分示例与本地项目的共享标识，不把它当作真实文件系统 ID：

```ts
import { ref } from 'vue' // 与原 import 合并
const origin = ref<'example' | 'local' | null>(null)
function loadProject(next: SourceProject, source: 'example' | 'local') {
  project.value = next
  origin.value = source
}
function clearProject() {
  project.value = null
  origin.value = null
}
```

用这些替换原 loadProject / clearProject，并在 return 中加入 origin。将调用方迁移到下节。origin 属于当前项目元数据，Lab 09 用来隔离笔记命名空间。

### 6.4 Step 3 — Coordinate imports in a composable

**新建 `src/composables/useProjectImport.ts`（完整）**：

```ts
import { onScopeDispose, ref } from 'vue'
import { useProjectStore } from '../stores/project'
import { readLocalProject } from '../services/fileReader'
import { loadFixtureProject } from '../services/fixtureLoader'
import type { SourceProject } from '../types/project'

type Task = (id: number) => Promise<SourceProject>
export function useProjectImport() {
  const store = useProjectStore()
  const loading = ref(false)
  const progress = ref({ done: 0, total: 0 })
  const error = ref('')
  let requestId = 0

  async function run(source: 'example' | 'local', task: Task): Promise<boolean> {
    const id = ++requestId
    loading.value = true
    error.value = ''
    progress.value = { done: 0, total: 0 }
    try {
      const next = await task(id)
      if (id !== requestId) return false
      store.loadProject(next, source)
      return true
    } catch (cause) {
      if (id === requestId) error.value = cause instanceof Error ? cause.message : String(cause)
      return false
    } finally {
      if (id === requestId) loading.value = false
    }
  }
  function importLocal(files: File[]) {
    return run('local', (id) =>
      readLocalProject(
        files,
        (done, total) => {
          if (id === requestId) progress.value = { done, total }
        },
        () => id !== requestId,
      ),
    )
  }
  function importExample() {
    return run('example', () => loadFixtureProject())
  }
  function cancel() {
    requestId++
    loading.value = false
    error.value = ''
  }
  onScopeDispose(cancel)
  return { loading, progress, error, importLocal, importExample, cancel }
}
```

`requestId` 是闭包内普通变量，不需要显示到模板；每次任务开始递增。旧任务完成时比较 id，如果不同则不更新 Store。finally 也必须判断 id，否则旧任务结束会把新任务的 loading 设为 false。取消操作只使结果失效，不能立即打断已经开始的 file.text()；reader 会在下一次检查时停止。onScopeDispose 保证离开页面后不会再由旧任务写入 Store。

**State invariant.** 导入成功前保持上一次成功项目；失败不清空当前项目；清空时使所有当前导入失效。

### 6.5 Step 4 — Add the directory chooser

**新建 `src/components/ProjectImport.vue`（完整）**：

```vue
<script setup lang="ts">
import { ref, onMounted } from 'vue'
defineProps<{ loading: boolean; done: number; total: number; error: string }>()
const emit = defineEmits<{ local: [files: File[]]; example: []; clear: []; cancel: [] }>()
const supported = ref(true)
onMounted(() => {
  supported.value = 'webkitdirectory' in document.createElement('input')
})
function onChange(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files ?? [])
  if (files.length) emit('local', files)
  input.value = ''
}
</script>
<template>
  <section class="import-controls">
    <label v-if="supported"
      >Import a local directory
      <input type="file" webkitdirectory multiple @change="onChange" />
    </label>
    <p v-else>Directory selection is not supported in this browser. Use the example.</p>
    <button type="button" @click="emit('example')">Load example</button>
    <button type="button" @click="emit('clear')">Clear project</button>
    <button v-if="loading" type="button" @click="emit('cancel')">Cancel</button>
    <p v-if="loading" role="status">Loading… {{ total ? `${done} / ${total}` : '' }}</p>
    <p v-if="error" role="alert">{{ error }}</p>
    <p>Source files stay in this browser session. Avoid selecting private or secret files.</p>
  </section>
</template>
<style scoped>
.import-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-4) 0;
}
button {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: var(--space-2) var(--space-3);
}
.import-controls p {
  width: 100%;
  color: var(--color-text-muted);
}
</style>
```

`event.target as HTMLInputElement` 是 TS 类型断言，不是运行时转换。此处监听的正是 input，语义明确。`Array.from` 把 FileList 转成数组；清空 input.value 允许再次选择同一目录。选择器取消时不触发导入。浏览器支持情况仍需实测。

**修改 `src/pages/ExplorerPage.vue`：** 增加两个 import：

```ts
import ProjectImport from '../components/ProjectImport.vue'
import { useProjectImport } from '../composables/useProjectImport'
const { loading, progress, error, importLocal, importExample, cancel } = useProjectImport()
```

在 script 中增加以下函数，保留原 selectFile 等逻辑：

```ts
async function resetWorkspace() {
  keyword.value = ''
  extension.value = 'all'
  expandedPaths.value = ['src']
  const query = { ...route.query }
  delete query.file
  await router.replace({ name: 'explorer', query })
}
async function onImportLocal(input: File[]) {
  if (await importLocal(input)) await resetWorkspace()
}
async function onImportExample() {
  if (await importExample()) await resetWorkspace()
}
async function onClearProject() {
  cancel()
  store.clearProject()
  await resetWorkspace()
}
```

删除 Lab 05 旧的两个按钮（resetExample 已不存在），在 project-info 后、workspace 前插入：

```vue
<ProjectImport
  :loading="loading"
  :done="progress.done"
  :total="progress.total"
  :error="error"
  @local="onImportLocal"
  @example="onImportExample"
  @clear="onClearProject"
  @cancel="cancel"
/>
```

保留 HomePage 的 RouterLink；现在它进入工作台后需点击 Load example。可选：初次进入且没有项目时自动调用示例加载，但必须区分“用户已主动清空”与“首次访问”；本实验不强制自动加载，避免违反清空语义。导入成功后重置 query 是为了避免旧项目的同名路径误导用户；刷新本地项目后只有路径，没有文件内容。若未来引入导航守卫，需扩展导航失败处理。

### 6.6 Checkpoint 6 — Verify boundaries

```text
ProjectImport.emit('local', File[])
  → ExplorerPage.onImportLocal
    → useProjectImport.run (id / loading / error)
      → fileReader (File[] → Promise<SourceProject>)
      → project Store.loadProject
        → files / filesByPath / filteredFiles / tree / selectedFile
          → FileTree & CodeViewer
```

- [ ] 导入一个小型真实项目，文件显示、搜索、代码高亮正常。
- [ ] 使用自建小目录测试 node_modules、隐藏文件、.env、credentials.json 被排除；不要使用真实密钥测试。
- [ ] 空目录、仅无效文件、超限时提示错误；此前项目仍存在。
- [ ] 快速连续导入 A/B、点击 Cancel 或离开页面，旧结果不覆盖新结果。
- [ ] 导入后查看浏览器 Network 和 Application：无源码上传、无源码 localStorage 记录。加载本应用 JS/CSS/字体或 Shiki 模块属于正常资源请求，不代表上传项目。
- [ ] 进入 Home，仍然能读到共享项目；刷新后本地项目消失。

**Exercise.** 临时让读取阶段延迟，预测并验证旧任务被丢弃。解释 `onProgress` 为什么由调用方注入而不是让 service import Vue。可选独立 Fetch 练习：从公开 JSON 请求数据，检查 response.ok，认识 HTTP 404 不必然让 fetch reject；不把 Fetch 引入本地导入主线。

**Submission.** `feat: support asynchronous local project import`。

---

<a id="lab07"></a>

# Lab 07 — Static Dependency Analysis: Parser, Resolver, Analyzer

**问题：已读取的源码只是字符串，怎样从中提取真正的模块引用并建立有向图？**

这是 VuCode 的核心实验。今天不要先做图形。我们要构建不依赖 Vue UI 的业务引擎，从确定的输入产生可验证的数据。静态 import 可能位于注释、字符串、脚本块中，不能简单用正则搜索 `import` 后的文字。

### 7.1 Reading

[MDN Modules](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Guide/Modules)：静态 import、导出与再导出、动态 import；[TypeScript Compiler API](https://github.com/microsoft/TypeScript/wiki/Using-the-Compiler-API)：createSourceFile、AST 遍历；[@vue/compiler-sfc](https://github.com/vuejs/core/tree/main/packages/compiler-sfc)：parse 与 descriptor；[TypeScript everyday types](https://www.typescriptlang.org/docs/handbook/2/everyday-types.html)：联合类型与接口。

Lexer 将文本切分成词法单元；Parser 按语法组织节点并产生 AST（抽象语法树）。Shiki 的显示 token 不等于用于依赖分析的 AST。Vue SFC 是多块文件；先用 SFC parser 提取 script 与 script setup，再用 TypeScript parser 读取 JS/TS 的模块声明。不编译、不执行被分析的项目。

图是节点和边的集合。本文规定 `source` 是发起 import 的文件，`target` 是被引用文件；因此出边代表直接依赖，入边代表反向依赖。循环 A→B→A 在静态图中合法存在，不表示一定发生运行时错误。我们不递归执行 import，只遍历输入文件，因此循环不会造成无限递归。

### 7.2 Step 1 — Establish types

在 `src/types/project.ts` 追加：

```ts
export type DependencyKind = 'runtime' | 'type' | 're-export'
export type Resolution = 'internal' | 'external' | 'unresolved'
export interface ModuleReference {
  specifier: string
  kind: DependencyKind
  typeOnly: boolean
}
export interface DependencyEdge extends ModuleReference {
  source: string
  target: string
  resolution: Resolution
}
export interface AnalysisResult {
  nodes: { id: string; label: string }[]
  edges: DependencyEdge[]
  diagnostics: { path: string; message: string }[]
}
```

节点 ID 直接使用 SourceFile.path，确保与文件树、URL 使用同一身份。typeOnly 区分纯类型依赖；混合导入仍视为 runtime。纯类型的再导出保留 kind=re-export 且 typeOnly=true。外部与未解析边保留原 specifier 作为 target，只有 internal 边的 target 才是节点 ID。

### 7.3 Step 2 — Extract static module references

```bash
pnpm add @vue/compiler-sfc
```

TypeScript 通常已由脚手架安装。确认 `pnpm list typescript vue @vue/compiler-sfc`；compiler-sfc 应与 Vue 版本兼容，优先使用相同版本，若不一致按项目实际版本调整。TS 此后用于浏览器端解析，属于运行功能依赖；可将当前已锁定的兼容版本从 devDependencies 移到 dependencies（避免无意升级），具体用 `pnpm add typescript@<当前版本>`，将占位符换成实际版本。打包体积后续在 Lab 10 测量。

**新建 `src/services/importParser.ts`（完整）**：

```ts
import ts from 'typescript'
import { parse } from '@vue/compiler-sfc'
import type { ModuleReference, SourceFile } from '../types/project'

type ParseResult = { references: ModuleReference[]; errors: string[] }
function scriptKind(path: string): ts.ScriptKind {
  if (path.endsWith('.tsx')) return ts.ScriptKind.TSX
  if (path.endsWith('.jsx')) return ts.ScriptKind.JSX
  if (path.endsWith('.ts')) return ts.ScriptKind.TS
  return ts.ScriptKind.JS
}
function readScript(text: string, name: string): ModuleReference[] {
  const ast = ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true, scriptKind(name))
  const refs: ModuleReference[] = []
  for (const node of ast.statements) {
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause
      const bindings = clause?.namedBindings
      const allNamedTypes =
        !clause?.name &&
        bindings &&
        ts.isNamedImports(bindings) &&
        bindings.elements.length > 0 &&
        bindings.elements.every((item) => item.isTypeOnly)
      const typeOnly = Boolean(clause?.isTypeOnly || allNamedTypes)
      refs.push({
        specifier: node.moduleSpecifier.text,
        kind: typeOnly ? 'type' : 'runtime',
        typeOnly,
      })
    }
    if (
      ts.isExportDeclaration(node) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const clause = node.exportClause
      const allNamedTypes =
        clause &&
        ts.isNamedExports(clause) &&
        clause.elements.length > 0 &&
        clause.elements.every((item) => item.isTypeOnly)
      refs.push({
        specifier: node.moduleSpecifier.text,
        kind: 're-export',
        typeOnly: Boolean(node.isTypeOnly || allNamedTypes),
      })
    }
  }
  return refs
}

export function parseModuleReferences(file: SourceFile): ParseResult {
  const references: ModuleReference[] = []
  const errors: string[] = []
  try {
    const path = file.path.toLowerCase()
    if (path.endsWith('.vue')) {
      const result = parse(file.content, { filename: file.path })
      for (const error of result.errors)
        errors.push(typeof error === 'string' ? error : error.message)
      for (const block of [result.descriptor.script, result.descriptor.scriptSetup]) {
        if (!block) continue
        if (block.src) {
          errors.push('External script src is not analyzed.')
          continue
        }
        const lang = block.lang ?? 'js'
        if (!['js', 'ts', 'jsx', 'tsx'].includes(lang)) {
          errors.push(`Unsupported script language: ${lang}`)
          continue
        }
        references.push(...readScript(block.content, `${file.path}.${lang}`))
      }
    } else if (/\.(ts|js|tsx|jsx)$/.test(path)) {
      references.push(...readScript(file.content, path))
    }
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error))
  }
  return { references, errors }
}
```

`ts.createSourceFile` 只创建语法树，不需要 tsconfig，也不创建 TypeScript Program 去做类型检查。遍历顶层 statements 已足以提取普通静态 import / export；类型守卫 `ts.isImportDeclaration` 缩小节点类型。字符串、注释里出现的 `import` 不会变成 ImportDeclaration。`import './style.css'` 无 importClause，是普通副作用导入；`import type { X } from ...` 为类型依赖。Vue script setup 不需要编译模板，只需抽取原脚本。

限制：本版不解析动态 import()、require()、CSS @import、模板自动注册、外部 script src、import equals、Vite 插件产生的隐式依赖。TypeScript parser 容错，能从部分错误源码得到 AST，本实现不是完整语法诊断器；仅报告 SFC 错误、捕获异常和不支持块。后续测试不得把“未检测到 TS 语法错误”解释成源码正确。

### 7.4 Step 3 — Resolve module specifiers into paths

Parser 只知道从某个文件读到了 `'../utils/format'`，不知道它对应 `src/utils/format.ts`。Resolver 要根据 source 所在目录及现有文件集合解析。

**新建 `src/utils/pathResolver.ts`（完整）**：

```ts
import type { Resolution } from '../types/project'
export interface ResolveResult {
  target: string
  resolution: Resolution
}
const extensions = ['.ts', '.tsx', '.js', '.jsx', '.vue', '.json', '.css', '.html', '.md']

export function normalizePath(path: string): string | null {
  const parts: string[] = []
  for (const part of path.replace(/\\/g, '/').split('/')) {
    if (!part || part === '.') continue
    if (part === '..') {
      if (parts.length === 0) return null
      parts.pop()
    } else parts.push(part)
  }
  return parts.join('/')
}

export function resolveSpecifier(
  source: string,
  specifier: string,
  files: ReadonlySet<string>,
): ResolveResult {
  const unresolved = (): ResolveResult => ({ target: specifier, resolution: 'unresolved' })
  if (
    !specifier ||
    /[?#]/.test(specifier) ||
    specifier.startsWith('/') ||
    specifier.startsWith('~') ||
    specifier.includes('\\') ||
    /^[a-z]+:/i.test(specifier)
  ) {
    return unresolved()
  }
  let raw: string
  if (specifier.startsWith('@/')) raw = `src/${specifier.slice(2)}`
  else if (
    specifier.startsWith('./') ||
    specifier.startsWith('../') ||
    specifier === '.' ||
    specifier === '..'
  ) {
    const parent = source.split('/').slice(0, -1).join('/')
    raw = parent ? `${parent}/${specifier}` : specifier
  } else {
    // 仅将普通 bare specifier 按第三方包约定分类，不验证是否安装
    return { target: specifier, resolution: 'external' }
  }
  const base = normalizePath(raw)
  if (base === null) return unresolved()
  const candidates = [base]
  if (!/\.[^/]+$/.test(base)) {
    candidates.push(...extensions.map((ext) => `${base}${ext}`))
    candidates.push(...extensions.map((ext) => `${base ? `${base}/` : ''}index${ext}`))
  }
  const target = candidates.find((path) => files.has(path))
  return target === undefined ? unresolved() : { target, resolution: 'internal' }
}
```

先处理不支持的路径形式，再判断是 `@/` 别名、相对路径或裸模块标识。`normalizePath` 将 `.` 忽略，`..` 弹出上一层；如果已经没有上一层，说明越过项目根目录，返回 null。`Set.has` 只接受真实文件路径，不能凭猜测创造节点。先尝试原路径，再按固定扩展名顺序尝试补全和 index；多候选时先匹配者获胜。

`@/`→`src/` 是本教材约定，不是所有项目真实配置；未识别的自定义裸别名可能被当成 external。此简化解析器不读取 tsconfig paths、package exports、Vite resolve 配置，不进行 TS 的 `.js`→`.ts` 映射，带 query 的导入也暂时 unresolved。README 必须说明这些边界。

### 7.5 Step 4 — Assemble the dependency graph

**新建 `src/services/dependencyAnalyzer.ts`（完整）**：

```ts
import type { AnalysisResult, DependencyEdge, SourceFile } from '../types/project'
import { parseModuleReferences } from './importParser'
import { resolveSpecifier } from '../utils/pathResolver'

export function analyzeDependencies(files: SourceFile[]): AnalysisResult {
  const paths = new Set(files.map((file) => file.path))
  const nodes = [...paths].map((id) => ({ id, label: id.split('/').pop() ?? id }))
  const edges: DependencyEdge[] = []
  const diagnostics: AnalysisResult['diagnostics'] = []
  const seen = new Set<string>()
  for (const file of files) {
    const parsed = parseModuleReferences(file)
    for (const message of parsed.errors) diagnostics.push({ path: file.path, message })
    for (const reference of parsed.references) {
      const resolved = resolveSpecifier(file.path, reference.specifier, paths)
      const edge = { ...reference, ...resolved, source: file.path }
      const key = JSON.stringify([
        edge.source,
        edge.target,
        edge.specifier,
        edge.kind,
        edge.typeOnly,
        edge.resolution,
      ])
      if (seen.has(key)) continue
      seen.add(key)
      edges.push(edge)
      if (edge.resolution === 'unresolved') {
        diagnostics.push({ path: file.path, message: `Unresolved import: ${edge.specifier}` })
      }
    }
  }
  return { nodes, edges, diagnostics }
}
```

Parser 提取引用，不决定依赖目标；Resolver 只定位目标，不需要读源文本；Analyzer 连接二者、去重、组织诊断。它们都不依赖 Vue、Router、Pinia 或 Vue Flow。这个边界使 Lab 09 可以独立测试。

### 7.6 Step 5 — Inspect before visualizing

**修改 `src/pages/ExplorerPage.vue`：** 增加 `import { analyzeDependencies } from '../services/dependencyAnalyzer'`，在 script 中加入：

```ts
const analysis = computed(() => analyzeDependencies(files.value))
```

在 workspace 后临时添加（仅开发检查，Lab 08 删除）：

```vue
<pre>{{ JSON.stringify(analysis, null, 2) }}</pre>
```

`analysis` 只读取 files；切换选中文件、搜索词不应导致分析器重新计算。切换项目时依赖改变才需要重算。因为本实现同步解析，较大项目可能阻塞 UI，第一版有导入大小限制；真正后台解析在后续 Web Worker 章节候选，而非本章。

**Expected output（Lab 01 教材自编八文件）.**

| source                       | target                       | kind / resolution  |
| ---------------------------- | ---------------------------- | ------------------ |
| src/main.ts                  | vue                          | runtime / external |
| src/main.ts                  | src/App.vue                  | runtime / internal |
| src/main.ts                  | src/assets/main.css          | runtime / internal |
| src/App.vue                  | src/components/Editor.vue    | runtime / internal |
| src/App.vue                  | src/components/StatusBar.vue | runtime / internal |
| src/components/Editor.vue    | src/stores/project.ts        | runtime / internal |
| src/components/Editor.vue    | src/utils/format.ts          | runtime / internal |
| src/components/StatusBar.vue | src/stores/project.ts        | runtime / internal |
| src/stores/project.ts        | src/types/project.ts         | type / internal    |

教材 fixture 预期 8 个节点、9 条边（8 internal、1 external）。如果你的实际 fixtures 不同，按真实 import 手工计算，不照抄数字。额外自编 A/B 循环引用时应输出两条边、不会递归卡死；`import './missing'` 标为 unresolved；注释 `// import ...` 不应产生边。

### 7.7 Checkpoint 7

- [ ] 手工预测教材 fixture 的边，与 JSON 比较。
- [ ] 验证相对路径、父目录、别名、index、外部包、未解析引用和类型导入。
- [ ] Parser/Resolver/Analyzer 不 import UI、Pinia、图形库；临时修改一条规则能解释结果变化。
- [ ] 有效节点和诊断分离；无 import 的文件仍是节点；循环不造成无限递归。

**Exercise.** 给样本添加 `export { formatName } from './utils/format'`，在合理所在路径下验证 kind。解释为什么 `import type` 不等于运行时模块执行。为什么静态边不意味着组件被渲染？写出一个本解析器无法正确处理但真实 Vite 能处理的引用例子，并记录限制。

**Submission.** `feat: implement static module dependency analysis`。

---

<a id="lab08"></a>

# Lab 08 — Dependency Graph and Multi-panel Interaction

**问题：如何在不改变分析引擎的前提下，将依赖数据变成可拖动、缩放和选择的图形？**

### 8.1 Reading and version selection

阅读 [Vue Flow](https://vueflow.dev/) 的 Nodes、Edges、交互与事件章节，[Vue 模板引用](https://cn.vuejs.org/guide/essentials/template-refs.html)（了解实例访问），以及[Vue Flow v2 迁移说明](https://vueflow.dev/learn/troubleshooting/migrate-to-v2)。本教材沿用原规划中的 `@vue-flow/core` **1.x** API（[v1 源码及 README](https://github.com/bcakmakoglu/vue-flow)）；较新的 v2 文档可能改用 `@xyflow/vue`，不要将两代包名、样式路径或事件接口混用。安装后以本地 1.x 类型声明和对应版本的文档为准。

```bash
pnpm add @vue-flow/core@1
```

本章不要求使用 Controls、MiniMap 插件，Vue Flow 本身可通过鼠标拖动、平移及滚轮缩放。若以后选择 v2，单独完成迁移并重新验证，而不是半途升级。

### 8.2 Step 1 — Design an adapter

分析器的 nodes 只包含 id 和 label，没有像素位置；edges 描述 import。图形库需要 position、id、样式等信息。Adapter（适配器）负责转换两种模型，不应让 Analyzer import Vue Flow 类型。这样即使将来换成另一款图形库，分析结果仍可复用。

**新建 `src/utils/graphAdapter.ts`（完整）**：

```ts
import { MarkerType, type Node, type Edge } from '@vue-flow/core'
import type { AnalysisResult } from '../types/project'

export function toGraph(result: AnalysisResult): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = result.nodes.map((node, i) => ({
    id: node.id,
    label: node.id,
    position: { x: (i % 3) * 280, y: Math.floor(i / 3) * 120 },
  }))
  const ids = new Set(nodes.map((node) => node.id))
  const seen = new Set<string>()
  const edges: Edge[] = []
  for (const edge of result.edges) {
    if (edge.resolution !== 'internal' || !ids.has(edge.source) || !ids.has(edge.target)) continue
    // 图形上同一对文件合并成一条边；详细引用仍留在 AnalysisResult。
    const id = JSON.stringify([edge.source, edge.target])
    if (seen.has(id)) continue
    seen.add(id)
    edges.push({ id, source: edge.source, target: edge.target, markerEnd: MarkerType.ArrowClosed })
  }
  return { nodes, edges }
}
```

本教材选择简单网格布局；它不是图论自动布局算法。图形节点的 label 使用完整路径防止同名文件混淆。外部包与 unresolved 引用没有对应文件节点，因此不画虚假的边，保留到 Inspector。合并平行边只是图形展示策略，分析引擎仍保留不同 specifier/kind。

### 8.3 Step 2 — Render a graph

**新建 `src/components/DependencyGraph.vue`（完整）**：

```vue
<script setup lang="ts">
import { ref, watch, computed } from 'vue'
import { VueFlow, type Node, type Edge, type NodeMouseEvent } from '@vue-flow/core'
import '@vue-flow/core/dist/style.css'
import '@vue-flow/core/dist/theme-default.css'
import type { AnalysisResult } from '../types/project'
import { toGraph } from '../utils/graphAdapter'

const props = defineProps<{ result: AnalysisResult; selectedPath: string }>()
const emit = defineEmits<{ select: [path: string] }>()
const nodes = ref<Node[]>([])
const edges = ref<Edge[]>([])
const tooLarge = computed(() => props.result.nodes.length > 200)
const related = computed(
  () =>
    new Set(
      props.result.edges
        .filter(
          (edge) =>
            edge.resolution === 'internal' &&
            (edge.source === props.selectedPath || edge.target === props.selectedPath),
        )
        .flatMap((edge) => [edge.source, edge.target]),
    ),
)

// 只在项目分析结果整体改变时重建图，不因选中文件改变而重置坐标。
watch(
  () => props.result,
  (result) => {
    if (tooLarge.value) {
      nodes.value = []
      edges.value = []
      return
    }
    const graph = toGraph(result)
    nodes.value = graph.nodes
    edges.value = graph.edges
  },
  { immediate: true },
)

watch(
  [() => props.result, () => props.selectedPath],
  () => {
    nodes.value = nodes.value.map((node) => ({
      ...node,
      class:
        node.id === props.selectedPath
          ? 'vucode-node-current'
          : related.value.has(node.id)
            ? 'vucode-node-related'
            : '',
    }))
  },
  { immediate: true },
)
function onNodeClick(event: NodeMouseEvent) {
  emit('select', event.node.id)
}
</script>
<template>
  <section class="graph-panel">
    <h2>Dependency Graph</h2>
    <p v-if="tooLarge">Graph hidden: more than 200 files. Source browsing is still available.</p>
    <p v-else-if="nodes.length === 0">No files to display.</p>
    <div v-else class="graph-canvas">
      <VueFlow
        v-model:nodes="nodes"
        v-model:edges="edges"
        fit-view-on-init
        :nodes-connectable="false"
        :delete-key-code="null"
        :edges-updatable="false"
        @node-click="onNodeClick"
      />
    </div>
  </section>
</template>
<style scoped>
.graph-panel {
  min-width: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  padding: var(--space-3);
}
.graph-panel h2 {
  font-size: var(--text-md);
  margin-bottom: var(--space-3);
}
.graph-canvas {
  height: 520px;
  background: var(--color-bg);
}
.graph-panel :deep(.vue-flow__node) {
  background: var(--color-surface);
  color: var(--color-text);
  border: 1px solid var(--color-text-muted);
  border-radius: var(--radius-md);
  width: 230px;
  font-family: var(--font-code);
  font-size: var(--text-xs);
  overflow-wrap: anywhere;
}
.graph-panel :deep(.vue-flow__node.vucode-node-current) {
  border: 2px solid var(--color-primary);
  background: var(--color-selected-bg);
  color: var(--color-selected-text);
}
.graph-panel :deep(.vue-flow__node.vucode-node-related) {
  border-color: var(--color-primary);
}
.graph-panel :deep(.vue-flow__edge-path) {
  stroke: var(--color-text-muted);
}
</style>
```

图形容器必须有明确高度，否则可能渲染成功但看不到图。`:deep()` 让 scoped 样式匹配第三方组件生成的后代 DOM。`v-model:nodes` 允许库把拖动后的位置写回本组件局部状态，位置不进入 AnalysisResult。第二个 watch 更新 node.class 时展开已有节点 `{ ...node }`，保留当前 position。使用库内置选择行为时，真正的应用选择仍是父页面 URL，不从图形的 selected 状态反向推导路由。禁止新建连接和键盘删除，避免把展示图变成可修改的依赖事实。

如果安装版本对某个可选属性或事件类型报错，先查 `pnpm list @vue-flow/core` 和该版本声明；保留 nodes/edges、node-click 核心接口，按对应版本修改禁用交互的属性。不允许直接将图形对象类型改成 any。图形重新加载时才重新布局；页面卸载后局部坐标不保存，属于本版有意限制。

### 8.4 Step 3 — Implement the inspector

**新建 `src/components/FileInspector.vue`（完整）**：

```vue
<script setup lang="ts">
import { computed } from 'vue'
import type { AnalysisResult } from '../types/project'
const props = defineProps<{ result: AnalysisResult; selectedPath: string }>()
const emit = defineEmits<{ select: [path: string] }>()
const outgoing = computed(() =>
  props.result.edges.filter((edge) => edge.source === props.selectedPath),
)
const incoming = computed(() =>
  props.result.edges.filter(
    (edge) => edge.resolution === 'internal' && edge.target === props.selectedPath,
  ),
)
const diagnostics = computed(() =>
  props.result.diagnostics.filter((item) => item.path === props.selectedPath),
)
</script>
<template>
  <section class="inspector">
    <h2>Inspector</h2>
    <p v-if="!selectedPath">Select a file.</p>
    <template v-else>
      <p>{{ selectedPath }}</p>
      <h3>Imports · {{ outgoing.length }}</h3>
      <ul>
        <li v-for="(edge, index) in outgoing" :key="index">
          <button
            v-if="edge.resolution === 'internal'"
            type="button"
            @click="emit('select', edge.target)"
          >
            {{ edge.target }}
          </button>
          <span v-else>{{ edge.specifier }} ({{ edge.resolution }})</span>
          <small> · {{ edge.typeOnly ? 'type-only' : edge.kind }}</small>
        </li>
      </ul>
      <h3>Imported by · {{ incoming.length }}</h3>
      <ul>
        <li v-for="(edge, index) in incoming" :key="index">
          <button type="button" @click="emit('select', edge.source)">{{ edge.source }}</button>
        </li>
      </ul>
      <h3>Diagnostics · {{ diagnostics.length }}</h3>
      <ul>
        <li v-for="(item, index) in diagnostics" :key="index">{{ item.message }}</li>
      </ul>
    </template>
  </section>
</template>
<style scoped>
.inspector {
  min-width: 0;
  padding: var(--space-4);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow-wrap: anywhere;
}
.inspector h2,
.inspector h3 {
  margin: var(--space-2) 0;
  font-size: var(--text-md);
}
.inspector ul {
  padding-left: var(--space-4);
}
.inspector button {
  color: var(--color-selected-text);
  background: transparent;
  border: 0;
  text-align: left;
  padding: 0;
}
.inspector small {
  color: var(--color-text-muted);
}
</style>
```

这里的计数是不同引用边数，并非唯一文件数；若产品要显示唯一直接依赖，需用 Set 按 target 去重，并改变标签。Inspector 不自己计算整个依赖图，也不直接跳路由；与 FileTree 一样只发出 select。

### 8.5 Step 4 — Integrate the three panels

**修改 `src/pages/ExplorerPage.vue`**：删除 Lab 07 的临时 JSON `<pre>`；增加两个 import：

```ts
import DependencyGraph from '../components/DependencyGraph.vue'
import FileInspector from '../components/FileInspector.vue'
```

在 `.workspace` 中保留原 sidebar。将原 `<CodeViewer :file="selectedFile" />` 替换为：

```vue
<div class="graph-column">
  <DependencyGraph :result="analysis" :selected-path="selectedPath" @select="selectFile" />
</div>
<div class="detail-column">
  <FileInspector :result="analysis" :selected-path="selectedPath" @select="selectFile" />
  <CodeViewer :file="selectedFile" />
</div>
```

把 workspace 样式修改为（原媒体查询内相关 workspace 规则替换，避免重复）：

```css
.workspace {
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1.1fr) minmax(0, 1fr);
  gap: var(--space-4);
  padding: var(--space-5) 0;
  align-items: start;
}
.graph-column,
.detail-column {
  min-width: 0;
}
.detail-column {
  display: grid;
  gap: var(--space-4);
}
@media (max-width: 1100px) {
  .workspace {
    grid-template-columns: 220px minmax(0, 1fr);
  }
  .detail-column {
    grid-column: 2;
  }
}
@media (max-width: 768px) {
  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }
  .detail-column {
    grid-column: auto;
  }
}
```

可在 project-info 中加入 `{{ analysis.nodes.length }} nodes · {{ analysis.edges.length }} references`。如果图形太宽，可调整 Design Tokens 布局宽度而不动 Analyzer。

### 8.6 Checkpoint 8 — One source of truth

```text
FileTree ── select ──┐
Graph ── node-click ─┼──→ ExplorerPage.selectFile → router.push
Inspector ─ select ──┘                              ↓
                                             route.query.file
                                                    ↓
                      FileTree.active ← selectedPath → Graph.class
                                            │
                           Inspector ←──────┴──────→ selectedFile → CodeViewer
```

- [ ] 内置示例显示 8 个文件节点（实际数据不同则按其数量），方向为 importer → imported。
- [ ] 外部及未解析边只在 Inspector/诊断中显示，不指向不存在的文件节点。
- [ ] 图节点、文件树、Inspector 点击均改变相同 URL，代码查看器与节点高亮同步。
- [ ] 拖动节点后再选择文件，节点位置不会自动重置；可缩放和平移。
- [ ] 清空或重新导入项目后，图形更新；大图隐藏时源码浏览仍然可用。

**Exercise.** 画出 Inspector 显示的入边/出边与图中箭头关系。尝试只显示当前文件的一阶邻居（先计算路径集合，再过滤适配后的 nodes/edges），不要改变 AnalysisResult。解释为什么不能在 computed 中每次按 selectedPath 重新生成网格位置。用键盘操作文件树并确认仍可到达同样的文件。

**Submission.** `feat: visualize interactive dependency graph and inspector`。

---

<a id="lab09"></a>

# Lab 09 — Persistence, Regression Tests, and Refactoring

**问题：如何证明核心功能没有被后续修改破坏，并允许用户在本地记录学习笔记？**

### 9.1 Reading

[VueUse useStorage](https://vueuse.org/core/useStorage/)（Usage、序列化）；[Vitest Getting Started](https://vitest.dev/guide/)（安装、Writing Tests、运行）；[Vue 测试](https://cn.vuejs.org/guide/scaling-up/testing.html)（测试类别）；[Vue 性能](https://cn.vuejs.org/guide/best-practices/performance.html)（避免不必要更新）。

内存状态刷新后消失；localStorage 由浏览器按 origin 持久化，通常能跨会话保留，但用户可清除。它不是加密的秘密存储。源码不得写入 localStorage、IndexedDB 或笔记缓存；用户输入的笔记本身可能含敏感信息，应明确提示。只保存显示偏好和用户主动输入的学习笔记。

### 9.2 Step 1 — Implement local notes

```bash
pnpm add @vueuse/core
```

两个项目都可能含 `src/App.vue`，甚至根目录同名。浏览器不能凭目录名提供可靠、跨会话的唯一项目 ID。本教材对示例使用固定命名空间，对本地项目由用户显式填写笔记集合标识，空标识时不允许写入。用户下次导入同一项目时选择相同标识；不同项目使用不同标识。不将源码或绝对路径保存用于识别。

**新建 `src/components/LearningNotes.vue`（完整）**：

```vue
<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useStorage } from '@vueuse/core'
import type { SourceProject } from '../types/project'
const props = defineProps<{
  project: SourceProject | null
  origin: 'example' | 'local' | null
  selectedPath: string
}>()
const notes = useStorage<Record<string, string>>('vucode:notes:v1', {})
const localNamespace = ref('')
watch(
  () => props.project,
  () => {
    localNamespace.value = ''
  },
)
const namespace = computed(() =>
  props.origin === 'example'
    ? 'example:v1'
    : props.origin === 'local' && localNamespace.value.trim()
      ? `local:${localNamespace.value.trim()}`
      : '',
)
const noteKey = computed(() =>
  namespace.value && props.selectedPath
    ? JSON.stringify([namespace.value, props.selectedPath])
    : '',
)
const note = computed({
  get: () => (noteKey.value ? (notes.value[noteKey.value] ?? '') : ''),
  set: (value: string) => {
    if (!noteKey.value) return
    notes.value = { ...notes.value, [noteKey.value]: value }
  },
})
function deleteNote() {
  const key = noteKey.value
  if (!key) return
  const next = { ...notes.value }
  delete next[key]
  notes.value = next
}
function clearAllNotes() {
  if (window.confirm('Delete all VuCode learning notes from this browser?')) notes.value = {}
}
</script>
<template>
  <section class="notes">
    <h2>Learning Notes</h2>
    <label v-if="origin === 'local'"
      >Note collection ID
      <input v-model="localNamespace" placeholder="e.g. vue-practice-01" />
    </label>
    <p>Notes and their file paths are saved locally. Do not enter secrets.</p>
    <textarea
      v-model="note"
      :disabled="!noteKey"
      rows="5"
      maxlength="10000"
      aria-label="File learning notes"
    />
    <button type="button" :disabled="!noteKey" @click="deleteNote">Delete note</button>
    <button type="button" @click="clearAllNotes">Clear all notes</button>
  </section>
</template>
<style scoped>
.notes {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}
.notes h2 {
  font-size: var(--text-md);
}
.notes p {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
textarea,
input,
button {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  padding: var(--space-2);
}
textarea {
  width: 100%;
  resize: vertical;
}
input {
  width: 100%;
}
</style>
```

`useStorage` 返回响应式 ref，负责读取与序列化；computed 既可有 getter 又可有 setter，此处将 v-model 写入当前文件对应键。`watch` 在项目整体变化时清空局部命名空间，避免将旧项目笔记误用于新项目。存储空间不足或浏览器限制时需进一步处理错误（可参考 useStorage 的 onError）；不要宣称任意笔记都能永久保存。本版每条笔记限制 10,000 字符，无全局大小管理。

**修改 `src/pages/ExplorerPage.vue`：** 增加 `import LearningNotes from '../components/LearningNotes.vue'`，将 storeToRefs 解构中加入 `origin`。在 detail-column 中 CodeViewer 下方加入：

```vue
<LearningNotes :project="project" :origin="origin" :selected-path="selectedPath" />
```

加载示例、选中文件、输入笔记、切换文件再返回，确认笔记隔离；刷新后加载示例应恢复笔记但不会恢复本地源码。浏览器 DevTools Application → Local Storage 查看实际键值。删除笔记后重新加载确认删除成功。

可选显示偏好练习：新增 `src/stores/preferences.ts`，使用 useStorage 保存 `codeFontSize`（13–18），在 App 根节点通过 style CSS 变量绑定 `--text-code`；不必为了存一个值创建复杂主题引擎。

### 9.3 Step 2 — Introduce automated tests

```bash
pnpm add -D vitest
```

选择与现有 Vite/Node 版本兼容的 Vitest。若脚手架已包含 Vitest，沿用配置，避免重复安装。`package.json` 的 scripts 中新增（保留其它现有字段）：

```json
"test": "vitest run",
"test:watch": "vitest"
```

以上是 scripts 内部片段，不是完整 JSON；添加时注意逗号。根目录创建 `tests/`，将测试与实际业务模块分离；若 tsconfig 不包含 tests，可用专用 tsconfig 配置测试类型检查（Vitest 运行不是完整 TS 类型检查）。

测试中 `describe` 分组，`it` 描述行为，`expect` 断言实际值。测试不是“代码运行了就算通过”，而是实际结果与预期一致。单元测试应尽量直接调用纯逻辑，不依赖真实浏览器、网络或 UI。

**新建 `tests/pathResolver.test.ts`（完整）**：

```ts
import { describe, expect, it } from 'vitest'
import { normalizePath, resolveSpecifier } from '../src/utils/pathResolver'
const files = new Set(['src/App.vue', 'src/utils/date.ts', 'src/router/index.ts'])
describe('path resolver', () => {
  it('resolves relative paths and extensions', () => {
    expect(resolveSpecifier('src/main.ts', './App.vue', files)).toEqual({
      target: 'src/App.vue',
      resolution: 'internal',
    })
    expect(resolveSpecifier('src/main.ts', './utils/date', files).target).toBe('src/utils/date.ts')
  })
  it('supports index and parent paths', () => {
    expect(resolveSpecifier('src/main.ts', './router', files).target).toBe('src/router/index.ts')
    expect(resolveSpecifier('src/utils/date.ts', '../App.vue', files).target).toBe('src/App.vue')
  })
  it('supports the documented alias', () => {
    expect(resolveSpecifier('src/main.ts', '@/utils/date', files).target).toBe('src/utils/date.ts')
  })
  it('classifies bare packages', () => {
    expect(resolveSpecifier('src/main.ts', 'vue', files).resolution).toBe('external')
  })
  it('does not invent targets or escape the root', () => {
    expect(resolveSpecifier('src/main.ts', './missing', files).resolution).toBe('unresolved')
    expect(resolveSpecifier('src/main.ts', '../../src/App.vue', files).resolution).toBe(
      'unresolved',
    )
    expect(normalizePath('../outside')).toBeNull()
  })
})
```

**新建 `tests/treeBuilder.test.ts`（完整）**：

```ts
import { describe, expect, it } from 'vitest'
import { buildFileTree } from '../src/utils/treeBuilder'
describe('file tree', () => {
  it('returns no roots for empty input', () => expect(buildFileTree([])).toEqual([]))
  it('merges shared prefixes and keeps same-name files distinct', () => {
    const tree = buildFileTree([
      { path: 'src/a/index.ts', content: '' },
      { path: 'src/b/index.ts', content: '' },
    ])
    expect(tree).toEqual([
      {
        kind: 'directory',
        name: 'src',
        path: 'src',
        children: [
          {
            kind: 'directory',
            name: 'a',
            path: 'src/a',
            children: [{ kind: 'file', name: 'index.ts', path: 'src/a/index.ts' }],
          },
          {
            kind: 'directory',
            name: 'b',
            path: 'src/b',
            children: [{ kind: 'file', name: 'index.ts', path: 'src/b/index.ts' }],
          },
        ],
      },
    ])
  })
})
```

**新建 `tests/dependencyAnalyzer.test.ts`（完整）**：

```ts
import { describe, expect, it } from 'vitest'
import { analyzeDependencies } from '../src/services/dependencyAnalyzer'
import { parseModuleReferences } from '../src/services/importParser'

describe('dependency analysis', () => {
  it('ignores comments and string literals', () => {
    const parsed = parseModuleReferences({
      path: 'src/a.ts',
      content: `// import './fake'\nconst text = "import './fake'"\nimport './real'`,
    })
    expect(parsed.references.map((ref) => ref.specifier)).toEqual(['./real'])
  })
  it('reads Vue script setup and type imports', () => {
    const result = analyzeDependencies([
      {
        path: 'src/App.vue',
        content: `<script setup lang="ts">import type { T } from './types'\nimport './main.css'</script><template><div /></template>`,
      },
      { path: 'src/types.ts', content: 'export interface T {}' },
      { path: 'src/main.css', content: '' },
    ])
    expect(result.nodes).toHaveLength(3)
    expect(result.edges).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ target: 'src/types.ts', kind: 'type', resolution: 'internal' }),
        expect.objectContaining({
          target: 'src/main.css',
          kind: 'runtime',
          resolution: 'internal',
        }),
      ]),
    )
  })
  it('deduplicates references and handles cycles', () => {
    const result = analyzeDependencies([
      { path: 'a.ts', content: "import './b'; import './b'" },
      { path: 'b.ts', content: "import './a'" },
    ])
    expect(result.edges).toHaveLength(2)
    expect(result.diagnostics).toHaveLength(0)
  })
  it('keeps unresolved references and re-exports', () => {
    const result = analyzeDependencies([{ path: 'a.ts', content: "export * from './missing'" }])
    expect(result.edges[0]).toMatchObject({ resolution: 'unresolved', kind: 're-export' })
    expect(result.diagnostics).toHaveLength(1)
  })
  it('handles an empty project', () => {
    expect(analyzeDependencies([])).toEqual({ nodes: [], edges: [], diagnostics: [] })
  })
})
```

运行 `pnpm test`。若模块导入编译失败，检查具体版本和 Vite/Vitest 配置；不要删除有意义的断言来让测试通过。以上测试是教材参考用例，实际项目运行结果由学习者记录。

**故障注入实验。** 将 pathResolver 的 `@/` 映射从 `src/` 暂改为 `lib/`，运行 test，预期 alias 测试失败。恢复映射后再次运行。如果错误代码也通过测试，说明测试没有覆盖真实要求。

### 9.4 Step 3 — Review module boundaries and refactor one feature

此时 ExplorerPage 拥有路由、导入、筛选、目录状态、依赖分析和页面布局，代码变长。将已经稳定的筛选和树逻辑抽离，而不是为了目录整齐创建空文件。

**新建 `src/composables/useFileSearch.ts`（完整）**：

```ts
import { computed, ref, type Ref } from 'vue'
import type { SourceFile } from '../types/project'
import { buildFileTree } from '../utils/treeBuilder'
export function useFileSearch(files: Readonly<Ref<SourceFile[]>>) {
  const keyword = ref('')
  const extension = ref('all')
  const expandedPaths = ref<string[]>(['src'])
  const isFiltering = computed(() => keyword.value.trim() !== '' || extension.value !== 'all')
  const filteredFiles = computed(() =>
    files.value.filter(({ path }) => {
      const lower = path.toLowerCase()
      return (
        lower.includes(keyword.value.trim().toLowerCase()) &&
        (extension.value === 'all' || lower.endsWith(`.${extension.value}`))
      )
    }),
  )
  const tree = computed(() => buildFileTree(filteredFiles.value))
  function toggleDirectory(path: string) {
    if (isFiltering.value) return
    expandedPaths.value = expandedPaths.value.includes(path)
      ? expandedPaths.value.filter((value) => value !== path)
      : [...expandedPaths.value, path]
  }
  function reset() {
    keyword.value = ''
    extension.value = 'all'
    expandedPaths.value = ['src']
  }
  return {
    keyword,
    extension,
    expandedPaths,
    isFiltering,
    filteredFiles,
    tree,
    toggleDirectory,
    reset,
  }
}
```

**修改 ExplorerPage：** 删除原 keyword、extension、expandedPaths、isFiltering、filteredFiles、tree、toggleDirectory 声明以及 buildFileTree import，增加：

```ts
import { useFileSearch } from '../composables/useFileSearch'
const {
  keyword,
  extension,
  expandedPaths,
  isFiltering,
  filteredFiles,
  tree,
  toggleDirectory,
  reset: resetSearch,
} = useFileSearch(files)
```

`resetWorkspace` 中的前三个赋值用 `resetSearch()` 代替。若 `ref` import 已无使用就删除。保留模板不变。重构前后运行测试、搜索、切换项目及折叠功能，证明行为不变。这里 composable 依赖 files 的 ref 而不是调用 Store 本身，因此更容易复用和测试。

### 9.5 Checkpoint 9

- [ ] 笔记在刷新后仍可恢复；源文件内容不进入持久化存储；不同集合和文件路径笔记不混用。
- [ ] 删除单条、清空全部操作正确；确认清空操作只影响笔记而非原项目。
- [ ] 三组测试全部运行并记录实际结果，故障注入使测试失败且恢复后通过。
- [ ] 至少完成一次有理由的重构，并对比 `git diff` 说明接口与依赖关系。
- [ ] 检查异常处理、过期任务、组件卸载、过大输入、文本渲染，记录已知限制。

**Exercise.** 给 resolver 增加带显式扩展名的未解析测试；给 parser 增加 `import { type T, value }` 混合导入测试；给树增加重复路径测试。思考为什么单元测试通过仍不能证明图形交互没有问题。可继续增加 Vue Test Utils 组件测试，但本课程要求核心纯逻辑测试加手工 UI 验收。

**Submission.** 建议分三次小提交：`feat: persist learning notes locally`、`test: cover dependency analysis and path resolution`、`refactor: extract file search composable`。

---

<a id="lab10"></a>

# Lab 10 — Engineering a Release

**问题：怎样让其他开发者无需你的本地环境也能运行、测试和使用 VuCode？**

### 10.1 Reading

[Vite 静态部署](https://cn.vite.dev/guide/static-deploy.html)（GitHub Pages、base、preview）；[环境变量与模式](https://cn.vite.dev/guide/env-and-mode.html)（VITE_、BASE_URL）；[GitHub About READMEs](https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/customizing-your-repository/about-readmes)；[MIT License](https://choosealicense.com/licenses/mit/)。

开发服务器与生产构建不同：开发时 Vite 按需提供模块；构建生成可部署的 dist；preview 在本地提供 dist 用于验证，并非推荐的生产服务器。所有浏览器端代码与打包资源都可能被用户检查，`VITE_` 环境变量不是秘密存储。

### 10.2 Step 1 — Export analysis without source text

**新建 `src/services/analysisExporter.ts`（完整）**：

```ts
import type { AnalysisResult } from '../types/project'
export function serializeAnalysis(result: AnalysisResult): string {
  return JSON.stringify(
    { schemaVersion: 1, nodes: result.nodes, edges: result.edges, diagnostics: result.diagnostics },
    null,
    2,
  )
}
export function downloadAnalysis(result: AnalysisResult) {
  const blob = new Blob([serializeAnalysis(result)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'vucode-analysis.json'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
```

serializeAnalysis 是纯函数，可独立测试；downloadAnalysis 是浏览器副作用。显式列出允许导出的字段，而不是 JSON.stringify(store) 导出整份项目。即便不包含完整源码和笔记，模块标识、文件路径与诊断仍可能包含敏感信息，因此下载前明确提醒。Blob URL 是当前浏览器内的临时引用，不是将文件上传到服务器。

**修改 ExplorerPage：** 增加 import 与按钮函数：

```ts
import { downloadAnalysis } from '../services/analysisExporter'
function exportAnalysis() {
  if (
    window.confirm(
      'Export file paths, module references and diagnostics? Source files and notes are not included.',
    )
  ) {
    downloadAnalysis(analysis.value)
  }
}
```

在 project-info 或 ProjectImport 后加入 `<button type="button" :disabled="!project" @click="exportAnalysis">Export analysis</button>`。按全局设计规范增加样式。打开下载的 JSON，检查 schemaVersion、节点、边、诊断字段，没有整个 project 或 notes。可以再为 serializeAnalysis 编写测试，验证允许字段。

### 10.3 Step 2 — Prepare documentation and reproducible builds

创建 `README.md`、`docs/architecture.md`、`docs/roadmap.md` 与 `LICENSE`。README 不能写尚未实现的功能。建议如下结构（按实际状态填写）：

```markdown
# VuCode

Explore and understand your codebase.

## Features

## Screenshot

## Quick Start

## How It Works

## Supported Module Resolution

## Privacy and Limitations

## Architecture

## Roadmap

## Contributing

## License
```

Quick Start 必须提供 Node/pnpm 的兼容版本及 `pnpm install`、`pnpm dev`；Screenshot 使用本地真实截图；在线 Demo 仅在成功部署后添加。README 的 Supported Module Resolution 要说明静态 import/re-export、默认 @/ 约定、扩展名和 index 的顺序、不支持动态 import/require/隐式依赖等。Privacy 要说明本地目录选择、内存源码、持久化笔记、导出的路径风险与项目限制，而不是笼统承诺绝对安全。示例源码只使用自己编写或许可证允许重新分发的文件。

`docs/architecture.md` 至少画出以下三张图：

1. 模块 import 依赖方向（main / router / pages / components / composables / stores / services / utils / types）。
2. 用户导入项目的数据流（File API → reader → composable → Store → derived views）。
3. 用户点击文件的事件链（tree/graph/inspector → router → selectedPath → CodeViewer）。

`docs/roadmap.md` 只列未来候选：循环检测、自动布局、公开 GitHub 仓库导入、Web Worker、更多路径解析规则、Vue 组件结构分析。不要把它们写成已完成功能。许可证由项目维护者选择；若选 MIT，用标准文本替换版权持有人与年份，并保留第三方许可证声明。字体是第三方依赖，检查其许可证；不要重新分发没有许可的外部字体或素材。

在根目录 `package.json` 明确 `packageManager`（例如 `pnpm@实际使用的版本`，不是照抄占位符）；根据实际 Vite 版本要求设置 Node 兼容范围。提交 `pnpm-lock.yaml`，忽略 node_modules、dist、真实私密文件和本地 .env。检查 `git status` 和 `.gitignore` 后再 stage。

本地执行：

```bash
pnpm install --frozen-lockfile
pnpm type-check
pnpm test
pnpm build
pnpm preview
```

`--frozen-lockfile` 确认 lockfile 与 package.json 一致；若不一致，在明确依赖改动后普通 `pnpm install` 更新锁文件并重新提交。观察 build 输出的资源大小；TypeScript Compiler API、Shiki、字体和图形库都增加体积。不能为了减少体积删除必要功能；可将 ExplorerPage 改为路由懒加载 `component: () => import('../pages/ExplorerPage.vue')`，比较构建结果。真正的后台分析属于后续功能。

### 10.4 Step 3 — Configure GitHub Pages

假设 GitHub 仓库名为 `vucode`（实际仓库名大小写以远程为准）。部署到 `https://用户名.github.io/vucode/` 时，Vite base 需要 `/vucode/`。如果使用用户站点或自定义域名则通常为 `/`。

**修改根目录 `vite.config.ts`：** 在既有 `defineConfig` 对象内加入 `base: '/vucode/'`，保留原 plugins、alias 等设置。不要整个覆盖 Vite 配置。路由在 Lab 04 使用 `createWebHashHistory(import.meta.env.BASE_URL)`，适应同一 base。

创建 GitHub 仓库或沿用现有仓库，确认默认分支名（下面示例为 main），配置 Pages 的 Source 为 GitHub Actions。项目 `package.json` 必须含真实的 packageManager 版本。本例工作流采用常见官方 action major tag；创建时对照 Vite 当前部署指南与 action 文档核对兼容版本，生产维护可进一步锁定提交 SHA。Node 示例为 22，按实际 Vite 版本最低要求替换为兼容的 LTS 版本。

**新建 `.github/workflows/deploy.yml`（参考完整工作流）**：

```yaml
name: Deploy VuCode to Pages
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: false
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm type-check
      - run: pnpm test
      - run: pnpm build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v4
```

build job 完成依赖安装、类型检查、测试和构建，上传 dist artifact；deploy job 只在 build 成功后执行。若实际 script 名不同先统一 package.json。若仓库权限或组织策略限制 Pages，按实际 Actions 日志处理，不应标记为已发布。

检查本地 diff 后提交与推送到你自己的仓库（已有远程则不重复添加）。等待 GitHub Actions 实际状态通过后，打开 Pages 提供的 URL，检查字体与 Shiki 懒加载资源是否 404；验证 hash 导航、导入、图形、笔记、导出。若失败，记录错误，不虚构 Demo 地址。

### 10.5 Final checkoff

| 验收项目   | 如何验证                                                 |
| ---------- | -------------------------------------------------------- |
| 可复现安装 | 另一个干净目录 clone 后 `pnpm install --frozen-lockfile` |
| 静态检查   | `pnpm type-check`                                        |
| 逻辑测试   | `pnpm test`，所有预期断言通过                            |
| 生产构建   | `pnpm build`、`pnpm preview`                             |
| 浏览器交互 | 示例、本地导入、搜索、路由、源码、图形、笔记、导出       |
| 隐私       | Network 与浏览器存储检查；无源码上传或持久化逻辑         |
| 文档       | 所有描述和当前实现一致                                   |
| 部署       | 实际 Pages URL 可打开，刷新和静态资源正常                |

**Final oral exam（自我验收）.** 不看答案，十分钟内画出 VuCode 的三个架构图。挑选一个 UI 操作追踪到原始数据处理函数。解释如果替换图形库、切换 Router 模式、增加文件格式，分别有哪些模块需要改变。独立提出一个局限并设计测试，验证 AI 的解决方案。能够解释、维护、扩展比背诵 API 更重要。

最后提交 `chore: prepare VuCode v0.1.0 release`。仅当实际发布验收通过时再创建 tag，例如 `git tag -a v0.1.0 -m "VuCode v0.1.0"` 并按需 `git push origin v0.1.0`。不要对已有 tag 强制覆盖。

---

<a id="appendix-a"></a>

# Appendix A — Day 2 Design System: Reference Styles

以下参考样式来自实际源码快照，再统一为本教材的三字体规范。读者在 Lab 02 使用；后续每章新增组件已包含局部样式。不要将这段附录全部粘进一个文件；按标题中的路径分别保存。Lab 04 后 `.app` 样式留在 App 壳，workspace 样式移到 ExplorerPage。

## A.1 Visual vocabulary

| Role                 | Value                               |
| -------------------- | ----------------------------------- |
| Brand / page heading | DM Serif Text, 400                  |
| Editorial / tagline  | IM Fell English Italic, 24px        |
| UI / code            | JetBrains Mono Variable             |
| Canvas               | #121212                             |
| Surface              | #191919                             |
| Accent               | #42b883                             |
| Syntax theme         | catppuccin-mocha (JS configuration) |
| Spacing              | 4 / 8 / 12 / 16 / 24 / 32 / 48px    |
| Radius               | 4 / 6 / 8px                         |

三款字体的中文覆盖有限，中文界面需要系统中文字体回退或另行引入兼容字体。语法高亮颜色由 Shiki 主题生成，不是普通 CSS 文本色。标题不强行使用 700 字重，因为 DM Serif Text 没有真实 700 样式。配色选择是本项目的视觉约定，不是 Vue 强制规则。

## A.2 `src/assets/styles/tokens.css`（完整文件）

```css
:root {
  /* ==================== Typography ==================== */

  --font-heading: 'DM Serif Text', Georgia, serif;
  --font-editorial: 'IM Fell English', Georgia, serif;
  --font-body: 'JetBrains Mono Variable', monospace;
  --font-code: var(--font-body);

  --text-xs: 12px;
  --text-sm: 13px;
  --text-md: 14px;
  --text-lg: 18px;
  --text-xl: 28px;
  --text-display: 56px;
  --text-subtitle: 24px;
  --text-code: 14px;

  --weight-regular: 400;
  --weight-medium: 500;
  --weight-semibold: 600;

  --leading-normal: 1.6;
  --leading-tight: 1.1;
  --leading-code: 26px;
  --tracking-tight: -0.025em;
  --tracking-normal: 0;
  --tracking-wide: 0.06em;

  /* ==================== Colors ==================== */

  --color-bg: #121212;
  --color-surface: #191919;
  --color-hover: #242424;
  --color-border: #2a2a2a;

  --color-text: #e1e9e5;
  --color-text-muted: #939b96;
  --color-text-editorial: #b5bdb8;

  --color-primary: #42b883;
  --color-selected-bg: #20332a;
  --color-selected-text: #8ed3ac;

  /* ==================== Spacing ==================== */

  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;

  /* ==================== Radius ==================== */

  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;

  /* ==================== Layout ==================== */

  --layout-max-width: 1440px;
  --sidebar-width: 280px;
  --viewer-min-height: 500px;

  /* ==================== Motion ==================== */

  --transition-fast: 150ms ease;
}
```

## A.3 `src/assets/styles/global.css`（完整文件）

```css
@import './tokens.css';

:root {
  color-scheme: dark;

  font-family: var(--font-body);
  font-size: var(--text-sm);
  font-weight: var(--weight-regular);
  line-height: var(--leading-normal);

  color: var(--color-text);
  background: var(--color-bg);

  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}

h1,
h2,
h3,
p {
  margin: 0;
}

button,
input,
textarea,
select {
  font: inherit;
  color: inherit;
}

button {
  cursor: pointer;
}

code,
pre,
kbd {
  font-family: var(--font-code);
}

button:focus-visible,
input:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 2px;
}

::selection {
  background: var(--color-selected-bg);
  color: var(--color-selected-text);
}

::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: var(--color-border);
  border-radius: var(--radius-sm);
}

::-webkit-scrollbar-thumb:hover {
  background: var(--color-text-muted);
}
```

## A.4 `src/App.vue`（仅替换 style 块）

```vue
<style scoped>
.app {
  max-width: var(--layout-max-width);
  margin: 0 auto;
  padding: 0 var(--space-6);
}

.project-info {
  padding: var(--space-5) 0;
  border-bottom: 1px solid var(--color-border);
}

.project-info h2 {
  font-family: var(--font-heading);
  font-size: var(--text-xl);
  font-weight: var(--weight-regular);
  line-height: var(--leading-tight);
}

.project-info p {
  margin-top: var(--space-2);
  font-size: var(--text-xs);
  color: var(--color-text-muted);
}

.workspace {
  display: grid;
  grid-template-columns: var(--sidebar-width) minmax(0, 1fr);
  gap: var(--space-5);
  padding: var(--space-5) 0;
  align-items: start;
}

.sidebar {
  min-width: 0;
}

.search-input {
  width: 100%;
  padding: var(--space-3);
  margin-bottom: var(--space-5);

  background: var(--color-surface);
  color: var(--color-text);

  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);

  font-size: var(--text-xs);

  transition: border-color var(--transition-fast);
}

.search-input:focus {
  border-color: var(--color-primary);
}

.search-input::placeholder {
  color: var(--color-text-muted);
}

@media (max-width: 768px) {
  .app {
    padding: 0 var(--space-4);
  }

  .workspace {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
```

## A.5 `src/components/AppHeader.vue`（仅替换 style 块）

```vue
<style scoped>
.app-header {
  padding: var(--space-6) 0 var(--space-5);
  border-bottom: 1px solid var(--color-border);
}

.brand-title {
  font-family: var(--font-heading);
  font-size: var(--text-display);
  font-weight: var(--weight-regular);
  line-height: var(--leading-tight);

  letter-spacing: var(--tracking-tight);
  color: var(--color-text);
}

.brand-tagline {
  margin-top: var(--space-2);

  font-family: var(--font-editorial);
  font-size: var(--text-subtitle);
  font-style: italic;
  font-weight: var(--weight-regular);
  line-height: 1.4;
  color: var(--color-text-editorial);
}
</style>
```

## A.6 `src/components/FileList.vue`（仅替换 style 块）

```vue
<style scoped>
.file-list {
  min-width: 0;
}

.file-list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-2);
  margin-bottom: var(--space-3);
}

.file-list-header h2 {
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  color: var(--color-text-muted);

  text-transform: uppercase;
  letter-spacing: var(--tracking-wide);
}

.file-list-header span {
  flex-shrink: 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}

ul {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);

  margin: 0;
  padding: 0;
  list-style: none;
}

.file-item {
  display: block;
  width: 100%;

  padding: var(--space-2) var(--space-3);

  background: transparent;
  color: var(--color-text);

  border: 0;
  border-left: 2px solid transparent;
  border-radius: var(--radius-sm);

  font-family: var(--font-code);
  font-size: var(--text-xs);
  text-align: left;
  overflow-wrap: anywhere;

  transition:
    background var(--transition-fast),
    color var(--transition-fast);
}

.file-item:hover {
  background: var(--color-hover);
}

.file-item.active {
  background: var(--color-selected-bg);
  color: var(--color-selected-text);
  border-left-color: var(--color-primary);
}

.empty-state {
  padding: var(--space-4) 0;
  color: var(--color-text-muted);
  font-size: var(--text-xs);
}
</style>
```

## A.7 `src/components/CodeViewer.vue`（仅替换 style 块）

```vue
<style scoped>
.code-viewer {
  min-width: 0;
  min-height: var(--viewer-min-height);

  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);

  overflow: hidden;
}

.viewer-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-4);

  padding: var(--space-3) var(--space-4);

  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);

  font-family: var(--font-code);
  font-size: var(--text-xs);
}

.file-path {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.viewer-meta {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex-shrink: 0;

  color: var(--color-text-muted);
}

.code-body {
  padding: var(--space-4) 0;
  overflow: auto;
  max-height: 70vh;
}

.code-line {
  display: flex;
  min-width: max-content;
  min-height: var(--leading-code);

  font-family: var(--font-code);
  font-size: var(--text-code);
  line-height: var(--leading-code);
}

.line-number {
  width: 52px;
  flex-shrink: 0;
  padding-right: var(--space-4);

  text-align: right;
  color: var(--color-text-muted);

  font-variant-numeric: tabular-nums;
  user-select: none;
}

.line-content {
  padding-right: var(--space-5);

  color: var(--color-text);
  white-space: pre;
  tab-size: 2;

  font-family: var(--font-code);
}

.empty-state {
  display: grid;
  min-height: var(--viewer-min-height);
  place-items: center;

  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

@media (max-width: 600px) {
  .viewer-meta {
    gap: var(--space-2);
  }

  .viewer-meta span:first-child {
    display: none;
  }
}
</style>
```

### A.8 Inspect your design

在 DevTools 中选择标题，查看 computed font-family 与 rendered fonts；如果字体没有加载，检查 Network、main.ts 字体 import 和 CSS token。选择一个文件按钮，观察 `.active` class 如何出现/消失；修改 `--color-selected-bg`，多个组件应共享这一变化。设计规范的价值是统一管理，而不是让所有 CSS 数字都变成变量。局部几何约束（例如行号宽度）若只出现一次，保留具体值也合理。

---

<a id="appendix-b"></a>

# Appendix B — JavaScript / TypeScript Primer

本附录不是 ECMAScript 语法手册，只介绍 VuCode 中实际会用到的知识。可在浏览器 DevTools Console 运行纯 JavaScript 片段。带有类型标注或 import 的 TypeScript 片段需要在项目中运行。以下示例各自独立，不要在同一作用域反复声明相同 const。

## B.1 Functions as values

普通函数 `function double(x) { return x * 2 }` 可写为 `const double = x => x * 2`。箭头函数只有一个表达式时自动返回；使用大括号函数体时须明确 return。无参数写 `() => ...`。箭头函数的 this 绑定不同于普通函数，本教材主要用于回调。

```js
function execute(fn) {
  return fn(3)
}
execute((x) => x * 2) // 6
```

execute 是高阶函数：它接收函数作为参数；`x => x * 2` 是回调函数，由 execute 调用。高阶函数也可以返回函数，例如 `const multiplyBy = n => x => x * n`，`multiplyBy(2)(5)` 得到 10。内部函数保留对 n 的访问，这叫闭包。

Vue 的 `computed(getResult)` 传入函数本身；`computed(getResult())` 则提前调用并传入返回值，通常不是我们需要的接口。Lab 02 的 onCleanup 回调也使用闭包捕获 cancelled。

## B.2 Array methods

```js
const files = [
  { path: 'App.vue', size: 120 },
  { path: 'main.ts', size: 80 },
  { path: 'router.ts', size: 60 },
]
```

| Expression                                  | Result                              |
| ------------------------------------------- | ----------------------------------- |
| `files.find(f => f.size > 70)`              | 第一个对象 App.vue                  |
| `files.filter(f => f.size > 70)`            | App.vue、main.ts 两个对象组成的数组 |
| `files.map(f => f.path)`                    | 三个文件路径组成的数组              |
| `files.some(f => f.size > 100)`             | true（至少一个）                    |
| `files.every(f => f.size > 100)`            | false（不是每一个）                 |
| `files.reduce((sum, f) => sum + f.size, 0)` | 260                                 |

find 不匹配时返回 undefined；filter 不匹配时返回 []；空数组的 every 返回 true，some 返回 false；reduce 有初始值 0 时空数组返回 0。map 的结果是新数组；这些方法本身不修改原数组，但回调仍可能改变对象。sort 会原地修改数组，若要保留原序先复制。

把 reduce 展开为循环：

```js
let sum = 0
for (const f of files) sum += f.size
```

理解语义比追求一行代码重要。如果回调太复杂，普通循环或具名函数更适合阅读和调试。

## B.3 Destructuring and spread

```js
const file = { path: 'App.vue', size: 120 }
const { path, size } = file
const { path: filePath } = file
const { name = 'Unknown' } = file
```

对象解构按属性名匹配，与顺序无关。冒号左边是原属性名，右边是新变量名。`{ path: filePath }` 等价于 `const filePath = file.path`。不存在的属性在 JS 中得到 undefined；TypeScript 若已知该属性不存在通常会报告错误。默认值只在属性值为 undefined 时生效。数组解构按位置：`const [a, b] = [10, 20]`。因此 `Object.entries` 的 `[path, content]` 名字可自由改变。

```js
files.map(({ path }) => path)
// 等价：files.map(file => file.path)
files.map(({ path: p }) => p)
```

函数收到完整对象，只在参数位置解构。`({ path })` 的括号不能省略，因为参数是解构模式。`f => ({ name: f.path })` 的括号则表示返回对象而不是函数体。

展开运算符：`[...a, ...b]` 拼接数组，`{ ...file, size: 200 }` 创建新对象并覆盖 size。展开是浅拷贝，嵌套对象仍可能共享引用。剩余参数 `function print(...args) {}` 则收集多个参数为数组。

## B.4 Missing values

`file?.content` 只在 file 为 null 或 undefined 时安全返回 undefined，不会吞掉其他错误。`file?.content ?? ''` 提供空值回退。`0 ?? 10` 得 0，`0 || 10` 得 10；空字符串、false 也会被 `||` 当作假值，但不会被 `??` 替换。选文件路径时要知道空字符串是否是有效值。

## B.5 Types, generics, Map and Set

```ts
interface SourceFile {
  path: string
  content: string
}
type MaybeFile = SourceFile | undefined
const filesByPath = new Map<string, SourceFile>()
const visited = new Set<string>()
```

`<string, SourceFile>` 是泛型实参，告诉 Map 键和值的类型。`Map.get()` 可能返回 undefined，`Map.has()` 返回 boolean。`Set` 保存唯一元素，适合判断某路径是否存在。`Record<string, T>` 表示字符串键到 T 的类型映射；若键可能缺失，更准确用 `Partial<Record<string, T>>`。`readonly` 与 `Readonly<T>` 是 TS 的编译期约束，不能替代运行时权限控制。

`type Node = { kind: 'file' } | { kind: 'directory'; children: Node[] }` 是联合类型；检查 kind 后才可访问 children。`as const` 可保留字面量类型或元组推断，`as SomeType` 是断言而非转换，不要用它掩盖不确定的外部数据。

## B.6 Async and error handling

```js
async function getValue() {
  return 42
}
async function run() {
  try {
    console.log(await getValue())
  } catch (error) {
    console.error(error)
  } finally {
    console.log('done')
  }
}
run()
```

async 函数总返回 Promise。await 取其 fulfilled 值，rejected 会在 await 处抛出。`Promise.all([p1, p2])` 等待所有成功结果，返回顺序与输入顺序一致而不是完成顺序。异步并不保证完成顺序，Lab 02 与 Lab 06 的取消标记/编号用来防止过期任务写入状态。

**Self-check（先预测再执行）**：

1. `[1,2,3].map(x => x > 1)` 与 `.filter(x => x > 1)` 有何区别？
2. `const { path: p } = { path: 'App.vue' }` 创建了哪一个变量？
3. `undefined ?? 'default'`、`'' ?? 'default'` 各是什么结果？
4. `const a = { nested: { x: 1 } }; const b = { ...a }; b.nested.x = 2`，a 的值会改变吗？为什么？
5. 为何 `await readLocalProject()` 后还要检查 requestId？

参考答案：1. `[false,true,true]` 与 `[2,3]`；2. p；3. 'default' 与空字符串；4. 会，浅拷贝共享 nested；5. 用户可能在等待期间启动新任务，旧结果不得覆盖新状态。

---

<a id="appendix-c"></a>

# Appendix C — Debugging and Lab Submission

## C.1 Common failures

| Symptom                | Inspect first                           | Reasoning                                         |
| ---------------------- | --------------------------------------- | ------------------------------------------------- |
| 页面空白               | 浏览器 Console、终端                    | import 路径、Vue 编译、运行异常                   |
| 设计变量不生效         | global.css 的 @import、Computed         | `token.css`/`tokens.css` 不一致或被覆盖           |
| 字体没有变化           | Network、Rendered Fonts                 | 安装不等于声明 font-family；检查字体名与 fallback |
| 搜索无响应             | keyword 与 filteredFiles                | ref 解包、computed 依赖、绑定接口                 |
| 点击深层文件无效       | FileTreeNode emits                      | 每一层是否转发事件                                |
| 文件名变了代码没变     | selectedFile、props.file                | 状态重复或传递错误                                |
| 快速切换显示旧代码     | CodeViewer watch                        | 过期异步结果、清理函数                            |
| 导入后空树             | FileList / webkitRelativePath、过滤规则 | 路径无效、扩展名不支持、超限                      |
| 图形空白               | 容器高度、nodes/edges、版本             | 零高度或 API 混用                                 |
| 部署后资源 404         | Vite base、Pages URL                    | 仓库子路径不匹配                                  |
| 本地运行正常但类型失败 | type-check 输出                         | Vite 转换不等于 TS 类型检查                       |

调试是一项实验：先记录可重复的输入与实际输出；建立一个可验证假设；一次只修改一个地方；观察是否解决；恢复临时调试代码；添加回归用例。不要先随机改多个文件再问为什么好了。

## C.2 Git and AI collaboration

每个 Lab 结束前执行：

```bash
git status
git diff
git diff --check
pnpm type-check
pnpm build
```

Lab 09 起增加 `pnpm test`。选择实际改动的文件 stage，检查 `git diff --cached`，再用本章建议英文 commit。不要提交 node_modules、dist、敏感文件或无关改动。`feat` 表示新增功能，`fix` 修复错误，`refactor` 不改变外部行为的结构调整，`test` 测试，`docs` 文档，`chore` 工程维护。UI 升级若新增高亮功能，使用 feat 比泛泛的 major refactor 更准确。

可以将以下提示词用于 AI 协作，但始终以自己当前仓库为输入：

> 我正在做 VuCode Lab XX。以下是当前文件与目标接口。请先说明需要修改的文件、依赖方向、状态所有权和输入输出；然后给出最小参考实现。区分完整文件和替换片段。解释关键语法，并设计可复现的正常与边界测试。所有命令使用 pnpm；不得声称未实际执行的测试通过。不要修改与本实验无关的功能。

## C.3 Lab report template

```markdown
# Lab XX — Title

## Implementation

- New files:
- Modified files:
- Removed files:
- Why these module boundaries:

## Execution trace

Write the steps from a UI event to the resulting state and rendered view.

## Verification

| Test | Expected | Actual | Pass/Fail |
| ---- | -------- | ------ | --------- |

## Debugging record

Reproduction, hypothesis, change, regression test.

## Reflection

Three concepts I can explain, one independent modification, one remaining question.

## Submission

Commit hash and actual test/build results.
```

### C.4 Final architecture reference

```text
src/
├── main.ts / App.vue / router/index.ts
├── pages/ (HomePage, ExplorerPage, AboutPage)
├── components/
│   ├── AppHeader.vue / SearchBar.vue / ProjectImport.vue
│   ├── FileTree.vue / FileTreeNode.vue / CodeViewer.vue
│   ├── DependencyGraph.vue / FileInspector.vue / LearningNotes.vue
├── composables/ (useProjectImport, useFileSearch)
├── stores/project.ts
├── services/
│   ├── fixtureLoader.ts / fileReader.ts / syntaxHighlighter.ts
│   ├── importParser.ts / dependencyAnalyzer.ts / analysisExporter.ts
├── utils/ (treeBuilder, pathResolver, graphAdapter)
├── types/project.ts
└── assets/styles/ (tokens.css, global.css)
fixtures/example-vue/src/ (sample source as data)
tests/ (treeBuilder, pathResolver, dependencyAnalyzer)
docs/ (architecture, roadmap, labs)
.github/workflows/deploy.yml
```

目录是前面实验的自然结果，不应第一天全部创建。以后研究更复杂的 Vue 项目时，沿着入口、路由、页面、组件、状态和 service 的 import 与数据流逐步阅读。可选参考 NeverRun-fe、VueUse 源码、Vue Core 的 reactivity 实现；仅分析公开代码，遵守许可证，不输入真实学校账号或凭据。

**End of laboratory manual.**
