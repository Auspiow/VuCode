---
title: 09 · 测试守护、隐私安全导出与 GitHub Pages 自动化发布
description: 建立高性价比的 Vitest 核心测试网，用原生 dialog 实现不含源码正文的 JSON 导出，并配置 GitHub Actions 将 VuCode 与 Guidebook 一键部署到 GitHub Pages。
---

# 09 · 测试守护、隐私安全导出与 GitHub Pages 自动化发布

功能全部跑通，离“真正可交付的现代前端工程”还差最后三块拼图：
1. **客观质量防线**：用 Vitest 测试网守护全部核心逻辑，以后每次让 AI 帮你加新功能，1 秒内就知道它有没有把旧逻辑改坏；
2. **隐私安全的数据导出**：把分析结果导出成带版本号的 JSON，同时**确保绝对不泄露用户的源代码正文**；
3. **可复现的自动化发布**：把你的 VuCode（甚至连同这本 VitePress 指南）正式部署到免费的 **GitHub Pages**，生成一个全世界都能打开的在线地址！

---

## Step 1：盘点你的测试守护网

因为从第 1 章起我们就坚持把 80% 的核心复杂度写在纯 TypeScript 模块里，现在你的 `tests/` 目录已经拥有了一套极快、极稳的核心测试：

| 测试文件 | 守护的核心能力 | 为什么高性价比？ |
| :--- | :--- | :--- |
| `tests/fileTreeBuilder.test.ts` | 目录合并、排序与嵌套树构造 | 纯函数，零 DOM 依赖，毫秒级运行 |
| `tests/fileSearch.test.ts` | 关键词与扩展名组合筛选 | 防止筛选条件回归失效 |
| `tests/pathResolver.test.ts` | `@/` 别名、相对路径、`..` 越界与扩展名补全 | 路径边界最多，最容易被 AI 改漏 |
| `tests/dependencyAnalysis.test.ts` | TS / Vue SFC AST 解析、类型边与去重 | 核心领域引擎的质量底线 |
| `tests/dependencyGraph.test.ts` | 作用域筛选、200 文件保护、Tarjan 分层与环路检测 | 算法复杂，靠肉眼看图根本测不出来 |

::: tip 用测试管住 AI 的黄金习惯
以后每当你让 AI 重构或新增功能时，先跑 `pnpm test` 确认绿灯；AI 改完后立刻再跑 `pnpm test` 和 `pnpm type-check`。**明确禁止 AI 为了通过测试而删除或削弱原有断言！**
:::

---

## Step 2：实现隐私安全的 JSON 导出与原生 `<dialog>`

用户可能想把 VuCode 算出来的依赖关系导出，丢给其他脚本或 AI 做架构分析。但用户导入的往往是公司私有代码，所以导出必须遵守两条底线：
1. **只导出拓扑元数据**：`{ schemaVersion: 1, nodes, edges, diagnostics }`，**绝不包含任何文件的 `content` 源码正文**；
2. **导出前明示内容**：点击 **Export JSON** 时弹出浏览器原生的 `<dialog>` 确认框，明确告诉用户“JSON 仅包含文件路径、模块引用与诊断信息”，确认后再下载。

### 读懂 `src/services/analysisExporter.ts`（17 行标准浏览器下载写法）

```ts
import type { AnalysisResult } from '../types/project'

export function serializeAnalysis({ nodes, edges, diagnostics }: AnalysisResult): string {
  return JSON.stringify({ schemaVersion: 1, nodes, edges, diagnostics }, null, 2)
}

export function downloadAnalysis(result: AnalysisResult) {
  const blob = new Blob([serializeAnalysis(result)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'vucode-analysis.json'
  document.body.append(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
```

注意最后一行 `URL.revokeObjectURL(url)`：浏览器用 `createObjectURL` 会在内存里挂住这份 `Blob`，下载触发后延迟释放，避免反复导出造成内存泄漏。

### 给 AI 的任务单

```text
请帮我实现隐私安全的分析结果导出功能：
1. 新建 `src/services/analysisExporter.ts`，导出 `serializeAnalysis`（带 `schemaVersion: 1`，仅包含 nodes、edges、diagnostics，严禁包含任何源码文本）和 `downloadAnalysis`（Blob 下载并定时 `URL.revokeObjectURL`）
2. 在 `src/components/ProjectWorkspace.vue` 工具栏右侧增加 "Export JSON" 按钮（分析未完成时 `:disabled="!analysis"`），点击打开原生 `<dialog ref="exportDialog">` 弹窗，说明导出内容范围，提供 Cancel 与 Download JSON 按钮
```

---

## Step 3：配置 GitHub Actions，一键发布到 GitHub Pages

**VuCode 可以直接部署到 GitHub Pages！** 因为它是纯静态前端应用（没有后端服务器），且路由采用单页 `/` + `?file=...` 查询参数，在 GitHub Pages 子路径（`https://<你的用户名>.github.io/VuCode/`）下天然兼容。

### 1. 确保 `package.json` 的 `build` 支持透传 `--base`

检查根目录 `package.json`：

```json
{
  "scripts": {
    "build": "run-p type-check \"build-only {@}\" --",
    "build-only": "vite build",
    "type-check": "vue-tsc --build"
  }
}
```

这里的 `{@}`（来自 `npm-run-all2`）会把 `pnpm build --base "/VuCode/"` 里的 `--base` 参数准确转发给 `vite build`，从而自动设置 `import.meta.env.BASE_URL` 和所有静态资源前缀。

### 2. 编写 `.github/workflows/deploy.yml`

```yaml
name: VuCode checks and Pages deployment

on:
  pull_request:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  build:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      pages: read
    steps:
      - uses: actions/checkout@v6
      - uses: pnpm/action-setup@v4
      - uses: actions/setup-node@v6
        with:
          node-version: '24'
          cache: pnpm
      - run: pnpm install --frozen-lockfile
      - run: pnpm test
      - name: Configure Pages
        if: github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'
        id: pages
        uses: actions/configure-pages@v5
      - name: Build and type-check
        run: pnpm build --base "${PAGES_BASE_PATH%/}/"
        env:
          PAGES_BASE_PATH: ${{ steps.pages.outputs.base_path }}
      - name: Upload Pages artifact
        if: github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'
        uses: actions/upload-pages-artifact@v4
        with:
          path: dist

  deploy:
    if: github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'
    needs: build
    runs-on: ubuntu-latest
    concurrency:
      group: github-pages
      cancel-in-progress: false
    permissions:
      pages: write
      id-token: write
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

### 3. 在 GitHub 仓库里开启 Pages 并发布（只需 2 步）

1. 打开你的 GitHub 仓库页面 → **Settings** → 左侧 **Pages** → **Build and deployment** → Source 选择 **GitHub Actions**；
2. 切到仓库顶部 **Actions** 标签 → 左侧选 **VuCode checks and Pages deployment** → 点击右侧 **Run workflow**（分支选 `main`）即可触发正式部署！
   - 如果你希望以后**每次 `git push` 到 `main` 都自动部署**（不用手动点 Run workflow），把工作流里 3 处 `github.event_name == 'workflow_dispatch' && github.ref == 'refs/heads/main'` 改成 `github.event_name != 'pull_request' && github.ref == 'refs/heads/main'` 即可。
   - 如果希望把 **VitePress 指南也一起部署** 到 `/VuCode/guide/`，只需在 `Upload Pages artifact` 之前加一步：
     ```yaml
      - name: Build guidebook
        if: github.event_name != 'pull_request' && github.ref == 'refs/heads/main'
        run: pnpm docs:build
        env:
          DOCS_BASE: "${{ steps.pages.outputs.base_path }}/guide/"
          DOCS_OUT_DIR: "../dist/guide"
     ```

---

## Step 4：全书终极验收 Checklist

在你正式对外分享自己的 VuCode 之前，跑一遍完整的生产级检查：

```bash
pnpm install --frozen-lockfile
pnpm test
pnpm build
pnpm preview
```

- [ ] `pnpm test` 全部单元测试通过；
- [ ] `pnpm build`（含 `vue-tsc --build` + `vite build`）零报错通过；
- [ ] 打开 `pnpm preview` 完整走一遍：内置示例 → 导入本地目录 → 导入 ZIP → 搜索筛选 → 多标签与浏览器后退 → 拖拽分栏 → 记笔记 → 依赖图与检查器 → Export JSON（确认文件里无源码正文）；
- [ ] 推送到 GitHub 并在 Actions 中完成 GitHub Pages 部署，打开线上地址验证全部功能正常。

恭喜你！到这里，你不仅亲手做出并发布了一个真正可用的现代 Vue 3 工程应用，更掌握了一套可以复用到任何项目上的 **“人控架构、AI 加速、工具验收”** 工程方法论。如果想继续挑战更深入的能力，去看看 [演进路线图 (Roadmap)](/reference/roadmap) 吧！
