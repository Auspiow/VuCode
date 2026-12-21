---
title: 02 · 响应式搜索、代码高亮服务与设计变量系统
description: 掌握最小状态与 computed 派生思维、Props/Emits 单向数据流、用 Shiki Token 渲染避免 XSS 并处理异步竞态，以及用 Design Tokens 管住 AI 的 CSS 样式。
---

# 02 · 响应式搜索、代码高亮服务与设计变量系统

第 1 章我们把文件列表打印出来了，但现在它还是“死”的——不能点、不能搜、也不能看代码。

这一章我们要把应用变成真正可用的代码阅读器，并重点解决新手和 AI 最容易踩的三个坑：
1. **状态冗余**：总喜欢新建一堆 `ref` 再写 `watch` 手动同步；
2. **安全与竞态**：直接把高亮 HTML 塞进 `v-html`，或者快速切换文件时显示错乱；
3. **样式失控**：每让 AI 写一个新组件，它就发明一套新颜色和间距，最后页面像拼布一样难看。

---

## Step 1：先立状态铁律——只存最小状态，其余全靠 `computed`

现在我们要实现两个交互：
- 输入关键词搜索文件路径；
- 勾选文件扩展名（如 `.ts`、`.vue`）进行过滤。

**在写代码前先盘点：真正需要用 `ref` 存的“原始状态”有几个？**
答案只有 **2 个**：
1. `keyword = ref('')`（用户输入的搜索词）
2. `selectedExtensions = ref<string[]>([])`（用户勾选的扩展名列表）

而下面这些全都是**算出来的（派生状态）**，必须用 `computed`：
- `fileTypes`：统计当前项目里每种扩展名各有多少个文件；
- `searching`：当前是否处于搜索/筛选状态（`Boolean(normalizedKeyword || selectedTypes.size)`）；
- `filteredFiles`：同时满足关键词和扩展名条件的文件列表。

```mermaid
flowchart LR
  P[project] --> U[useFileSearch]
  K[keyword ref] --> U
  E[selectedExtensions ref] --> U
  U --> FT[fileTypes computed]
  U --> S[searching computed]
  U --> FF[filteredFiles computed]
```

**为什么坚持这条铁律？** 因为 `computed` 会自动追踪依赖并缓存结果：只要 `project`、`keyword` 或 `selectedExtensions` 任意一个变了，`filteredFiles` 自动重算，绝对不可能出现“清空搜索词后列表没更新”的同步 Bug。

### 先抽一个小工具：`src/utils/fileExtensions.ts`

把“从路径里提取扩展名”以及“支持的代码扩展名列表”单独放在 `utils/`，因为后面第 5 章导入文件夹、第 3 章选图标都要复用它。

### 拆解 Composable：`src/composables/useFileSearch.ts`

什么是 **Composable（组合式函数）**？其实就是以 `use` 开头、内部封装了 `ref` / `computed` / 辅助方法的普通 TypeScript 函数。把搜索逻辑装进 `useFileSearch.ts` 后，`App.vue` 只需要一行调用就能拿到全部响应式能力，不会变得臃肿。

---

## Step 2：用 Design Tokens 给 AI 的样式套上“紧箍咒”

新手让 AI 写界面，最头疼的是：第 1 次让它写头部用了 `#1e293b`，第 2 次让它写侧边栏用了 `#1f2937`，第 3 次写按钮又用了 `#111827`。

**工程解法：先建一份 `src/assets/styles/tokens.css`（设计令牌）和 `src/assets/styles/global.css`，以后所有组件样式只准用这里的 CSS 变量。**

在 `src/assets/styles/tokens.css` 定义全站统一的颜色、字体、字号、间距、圆角和过渡时长：

```css
:root {
  /* 颜色 */
  --color-bg: #121212;
  --color-surface: #1a1a1a;
  --color-border: #2c2c2c;
  --color-hover: #242424;
  --color-text: #ececec;
  --color-text-muted: #9a9a9a;
  --color-primary: #42b883;
  --color-selected-bg: rgb(66 184 131 / 14%);
  --color-selected-text: #6ee7b7;

  /* 字体与间距 */
  --font-code: 'JetBrains Mono Variable', ui-monospace, monospace;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 20px;
  --space-6: 24px;
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 10px;
  --text-xs: 12px;
  --text-sm: 14px;
  --text-md: 16px;
  --leading-code: 1.65;
  --viewer-min-height: 420px;
  --transition-fast: 120ms ease;
}
```

并在 `src/main.ts` 顶部引入 `./assets/styles/tokens.css` 与 `./assets/styles/global.css`（以及你想安装的字体包，如 `@fontsource-variable/jetbrains-mono`）。

---

## Step 3：语法高亮服务与“零 `v-html`”安全渲染

安装 Shiki（VS Code 同款语法高亮引擎）：

```bash
pnpm add shiki
```

### 为什么高亮逻辑要拆成 `src/services/syntaxHighlighter.ts`？

不要在 `CodeViewer.vue` 里直接 `import shiki`！把它封装成一个薄薄的服务接口：

```ts
import { codeToTokens } from 'shiki/bundle/web'
import type { SourceFile } from '../types/project'

export interface CodeToken {
  content: string
  color?: string
}

export function getFileLanguage(path: string): SupportedLanguage { ... }
export async function highlightFile(file: SourceFile): Promise<CodeToken[][]> { ... }
```

**注意这里两个非常漂亮的设计细节**：
1. **用 `codeToTokens` 而不是 `codeToHtml`**：
   - `codeToHtml` 返回一大段 HTML 字符串，组件不得不使用 `v-html` 渲染——任何时候把用户导入的外部文件内容塞进 `v-html`，都是潜在的 XSS 注入风险。
   - `codeToTokens` 返回的是**二维数组 `CodeToken[][]`**（外层是行，内层是这一行的每个词法片段 `{ content, color }`）。我们在模板里用普通的双花括号 <code v-pre>{{ token.content }}</code> 渲染，Vue 会自动做纯文本转义，**天生免疫 XSS**，还能轻松加行号！
2. **引入 `shiki/bundle/web` 而不是全量 `shiki`**：只打入前端常见语言包，体积比包含上百种语言的全量包小得多。

---

## Step 4：把任务派给 AI（带完整边界约束）

```text
请按以下要求实现代码搜索与代码高亮阅读器，严格遵守分层和约束：

## 1. 新建 src/composables/useFileSearch.ts
- 签名：`export function useFileSearch(project: Readonly<Ref<SourceProject | null>>)`
- 内部只用 ref 保存 `keyword` 和 `selectedExtensions`，其余 `fileTypes`、`searching`、`filteredFiles` 全部用 computed 派生
- 提供 `reset()` 方法清空搜索条件

## 2. 新建 src/services/syntaxHighlighter.ts
- 使用 `shiki/bundle/web` 的 `codeToTokens`（禁止使用 codeToHtml）
- 导出 `CodeToken` 接口、`getFileLanguage(path)`（未知扩展名回退为 `'text'`）、`highlightFile(file)`（先统一 `\r\n` 为 `\n` 再高亮，使用 `'github-dark'` 主题）
- 禁止引入任何 Vue API

## 3. 新建 src/components/CodeViewer.vue
- Props：`{ file: SourceFile | undefined }`
- 禁止使用 `v-html`：将 `CodeToken[][]` 逐行用 `<span>` 和 `:style="{ color: token.color }"` 渲染，并带左侧行号
- 渐进体验：异步高亮完成前先用 `plainLines` 立即展示纯文本，避免白屏闪烁
- 必须处理异步竞态：在 `watch(() => props.file, ..., { immediate: true })` 中使用 `onCleanup` 标记取消，丢弃过期的异步高亮结果
- 样式只允许使用 `src/assets/styles/tokens.css` 中的 CSS 变量，禁止硬编码色值
```

---

## Step 5：精读 `CodeViewer.vue` 里最值钱的 25 行代码

AI 写完 `CodeViewer.vue` 后，重点盯住它的 `watch` 区块——这是整个前端异步编程里最经典的一课：

```ts
const plainLines = computed<CodeToken[][]>(
  () => props.file?.content.split(/\r\n?|\n/).map((content) => [{ content }]) ?? [],
)
const highlightedLines = shallowRef<CodeToken[][] | null>(null)
const lines = computed(() => highlightedLines.value ?? plainLines.value)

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
      if (!cancelled) {
        highlightedLines.value = tokens
      }
    } catch (error) {
      console.warn('Syntax highlighting failed:', error)
    }
  },
  { immediate: true },
)
```

**为什么这段代码堪称教科书级别？**
1. **秒开无闪烁**：切换文件瞬间先把 `highlightedLines.value = null`，此时 `lines` 立刻回退显示 `plainLines`（纯文本），用户零等待就能读代码；几十毫秒后 Shiki 算完，`highlightedLines` 更新，颜色平滑浮现。
2. **用 `shallowRef` 存 `highlightedLines`**：一个 500 行代码文件可能拆出 5000 个 token 对象，如果用普通 `ref`，Vue 会给这 5000 个只读对象全套上响应式代理，白白浪费 CPU；`shallowRef` 只追踪整体替换。
3. **`onCleanup` 消除异步竞态**：假设用户先点了一个很大的文件 A（高亮需 300ms），10ms 后马上改点了小文件 B（高亮需 5ms）。文件 B 早就显示出来了，300ms 后文件 A 的 Promise 才返回——如果没有 `onCleanup` 把 A 那次回调的 `cancelled` 设为 `true`，界面就会突然把文件 B 覆盖成文件 A 的高亮内容！

---

## Step 6：AI 代码审查排雷（Checklist）

- [ ] **是否偷偷用了 `v-html`？** 只要看到 `v-html`，立刻打回改成 Token 列表渲染。
- [ ] **是否用 `watch` 手动维护 `filteredFiles`？** 打回改成 `computed`。
- [ ] **是否漏掉 `onCleanup`？** 连续快速点击不同文件测试，确认不会出现“文件名是 B，代码内容却是 A”的错位。
- [ ] **CSS 里有没有冒出 `#333`、`#fff`、`14px` 之外的野生硬编码颜色？** 全部替换为 `var(--color-...)`。
- [ ] **未知后缀文件（如 `.txt` 或无后缀）会不会让 Shiki 抛异常卡死？** 检查 `getFileLanguage` 是否安全回退到 `'text'`，且 `highlightFile` 调用外有 `try/catch`（即使高亮失败也能保底看纯文本）。

---

## Step 7：本章验收与提交

1. 跑 `pnpm type-check` 确认零错误；
2. 顺手让 AI 为 `useFileSearch` 补一份单元测试 `tests/fileSearch.test.ts`（测试关键字大小写不敏感、扩展名筛选、组合筛选、`reset()`），运行 `pnpm test` 全部通过；
3. 在浏览器里点击不同文件、输入搜索词、快速连点切换文件，确认体验丝滑；
4. 提交里程碑：

```bash
git add .
git commit -m "feat: add reactive file search, design tokens, and shiki code viewer"
```
