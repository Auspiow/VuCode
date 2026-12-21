import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'

// 本地开发默认 '/'；CI 部署到 GitHub Pages 子路径时通过环境变量传入，如 '/VuCode/guide/'
const base = process.env.DOCS_BASE || '/'
// 如果要随主应用一起打包到根目录 dist/guide，可通过 DOCS_OUT_DIR 覆盖输出目录
const outDir = process.env.DOCS_OUT_DIR || './.vitepress/dist'

export default withMermaid(
  defineConfig({
    lang: 'zh-CN',
    title: 'VuCode Guidebook',
    description: 'Learn Vue by building something real with AI.',
    base,
    outDir,

    // 排除历史归档草稿，保留在 Git 中但不构建为页面
    srcExclude: ['archive/**'],

    lastUpdated: true,
    cleanUrls: true,

    vite: {
      optimizeDeps: {
        // pnpm 严格隔离下，需要通过 mermaid 链式声明预构建其 CJS 子依赖（如 dayjs）
        include: ['mermaid', 'mermaid > dayjs', 'mermaid > @braintree/sanitize-url', 'mermaid > debug'],
      },
    },

    themeConfig: {
      nav: [
        { text: '实战指南', link: '/guide/', activeMatch: '/guide/' },
        { text: '系统架构', link: '/reference/architecture', activeMatch: '/reference/' },
        { text: '附录', link: '/appendix/ai-collaboration', activeMatch: '/appendix/' },
        // 如果和主应用共部署，可以放一个返回 VuCode 应用的入口
        { text: '打开 VuCode', link: 'https://auspiow.github.io/VuCode/' },
      ],

      sidebar: [
        {
          text: '从零打造 VuCode',
          items: [
            {
              text: '00 · 导读与控 AI 工作法',
              link: '/guide/',
              collapsed: true,
              items: [
                { text: '我们要做出什么', link: '/guide/#_1-我们最终要做出什么' },
                { text: '五层目录架构', link: '/guide/#_2-先装好你的方向盘-五层目录架构' },
                { text: '控 AI 五步工作法', link: '/guide/#_3-本书的-控-ai-五步工作法' },
                { text: '环境准备', link: '/guide/#_4-环境准备-5-分钟搞定' },
              ],
            },
            {
              text: '01 · 初始化项目与数据契约',
              link: '/guide/01-bootstrap-and-fixtures',
              collapsed: true,
              items: [
                { text: '创建工程与 TS 护栏', link: '/guide/01-bootstrap-and-fixtures#step-1-创建工程并清理脚手架' },
                { text: '搞懂 Vue 启动链路', link: '/guide/01-bootstrap-and-fixtures#step-2-5-分钟彻底搞懂-vue-应用的启动链路' },
                { text: '先立 SourceProject 契约', link: '/guide/01-bootstrap-and-fixtures#step-3-先立数据契约-再写一行-ui-代码' },
                { text: '约束型 Prompt 与加载器', link: '/guide/01-bootstrap-and-fixtures#step-5-第一次给-ai-下达「约束型任务单」' },
                { text: '审查排雷与验收', link: '/guide/01-bootstrap-and-fixtures#step-7-ai-代码审查排雷-checklist' },
              ],
            },
            {
              text: '02 · 响应式搜索与代码高亮',
              link: '/guide/02-reactive-viewer-and-shiki',
              collapsed: true,
              items: [
                { text: '最小状态与 computed', link: '/guide/02-reactive-viewer-and-shiki#step-1-先立状态铁律——只存最小状态-其余全靠-computed' },
                { text: '用 Design Tokens 管住样式', link: '/guide/02-reactive-viewer-and-shiki#step-2-用-design-tokens-给-ai-的样式套上-紧箍咒' },
                { text: 'Shiki 无 v-html 安全高亮', link: '/guide/02-reactive-viewer-and-shiki#step-3-语法高亮服务与-零-v-html-安全渲染' },
                { text: '精读竞态取消与审查', link: '/guide/02-reactive-viewer-and-shiki#step-5-精读-codeviewer-vue-里最值钱的-25-行代码' },
              ],
            },
            {
              text: '03 · 递归文件树与图标系统',
              link: '/guide/03-recursive-file-tree',
              collapsed: true,
              items: [
                { text: '可辨识联合类型建模', link: '/guide/03-recursive-file-tree#step-1-先用-可辨识联合类型-把树的数据结构定死' },
                { text: '纯函数路径转树', link: '/guide/03-recursive-file-tree#step-2-算法与界面分离——先写纯函数-buildfiletree' },
                { text: '目录折叠状态归属', link: '/guide/03-recursive-file-tree#step-3-想清楚一个核心设计——-目录折叠状态-该存哪' },
                { text: '离线图标与递归组件', link: '/guide/03-recursive-file-tree#step-6-读懂递归组件的关键技巧' },
              ],
            },
            {
              text: '04 · 多标签工作台与 URL 状态',
              link: '/guide/04-workspace-and-url-state',
              collapsed: true,
              items: [
                { text: '状态归属与 Composable 取舍', link: '/guide/04-workspace-and-url-state#step-1-先画一张-状态归属表-再决定工具' },
                { text: 'URL 单一事实源机制', link: '/guide/04-workspace-and-url-state#step-2-理解-url-单一事实源-的流转机制' },
                { text: '精读 useWorkspace 实现', link: '/guide/04-workspace-and-url-state#step-4-精读-useworkspace-ts-的核心实现' },
                { text: '审查排雷与验收', link: '/guide/04-workspace-and-url-state#step-5-ai-代码审查排雷-checklist' },
              ],
            },
            {
              text: '05 · 本地导入与可取消异步',
              link: '/guide/05-project-import-and-async',
              collapsed: true,
              items: [
                { text: '安全与防 ZIP 炸弹护栏', link: '/guide/05-project-import-and-async#step-1-写导入器前-先立下安全与资源护栏-src-services-projectimport-ts' },
                { text: 'AbortSignal / shallowRef / 分包', link: '/guide/05-project-import-and-async#step-2-设计异步调度架构-图解三件法宝' },
                { text: '精读异步调度状态机', link: '/guide/05-project-import-and-async#step-4-精读-useprojectimport-ts-中最容易写错的-30-行' },
                { text: '审查排雷与自举验收', link: '/guide/05-project-import-and-async#step-5-ai-代码审查排雷-checklist' },
              ],
            },
            {
              text: '06 · 可拖拽分栏与学习笔记',
              link: '/guide/06-resizable-layout-and-notes',
              collapsed: true,
              items: [
                { text: 'CSS Grid 与无障碍拖拽', link: '/guide/06-resizable-layout-and-notes#step-1-可拖拽三栏布局的正确打开方式' },
                { text: 'v-if + v-show 懒挂载保活', link: '/guide/06-resizable-layout-and-notes#step-2-视图切换的性能巧思-v-if-v-show-组合拳' },
                { text: '本地笔记与跨标签同步', link: '/guide/06-resizable-layout-and-notes#step-3-本地学习笔记-learningnotes-vue-的四个工程细节' },
                { text: '审查排雷与验收', link: '/guide/06-resizable-layout-and-notes#step-5-ai-代码审查排雷-checklist' },
              ],
            },
            {
              text: '07 · AST 依赖分析与 Worker',
              link: '/guide/07-static-dependency-analysis',
              collapsed: true,
              items: [
                { text: '三段式流水线与契约', link: '/guide/07-static-dependency-analysis#step-1-先设计清晰的-三段式流水线-与数据契约' },
                { text: 'AST 解析器与路径解析器', link: '/guide/07-static-dependency-analysis#step-2-拆解三个纯函数模块的原理' },
                { text: '6 行代码接入 Web Worker', link: '/guide/07-static-dependency-analysis#step-3-为什么只要-6-行代码就能放进-web-worker' },
                { text: '审查排雷与验收', link: '/guide/07-static-dependency-analysis#step-5-ai-代码审查排雷-checklist' },
              ],
            },
            {
              text: '08 · 分层依赖图与检查器',
              link: '/guide/08-dependency-graph-and-inspector',
              collapsed: true,
              items: [
                { text: '适配器模式隔离图库', link: '/guide/08-dependency-graph-and-inspector#step-1-先隔离第三方库——为什么必须有-graphadapter-ts' },
                { text: 'Tarjan 分层与环路检测', link: '/guide/08-dependency-graph-and-inspector#step-2-5-分钟搞懂分层算法与循环依赖检测' },
                { text: '异步懒加载与三栏联动', link: '/guide/08-dependency-graph-and-inspector#step-3-用-defineasynccomponent-保护首屏体积' },
                { text: '终极自举验收', link: '/guide/08-dependency-graph-and-inspector#step-6-本章验收与终极-自举时刻' },
              ],
            },
            {
              text: '09 · 测试、导出与 Pages 发布',
              link: '/guide/09-testing-export-and-release',
              collapsed: true,
              items: [
                { text: 'Vitest 核心测试网', link: '/guide/09-testing-export-and-release#step-1-盘点你的测试守护网' },
                { text: '隐私安全 JSON 导出', link: '/guide/09-testing-export-and-release#step-2-实现隐私安全的-json-导出与原生-dialog' },
                { text: 'GitHub Pages 自动化发布', link: '/guide/09-testing-export-and-release#step-3-配置-github-actions-一键发布到-github-pages' },
                { text: '全书终极验收', link: '/guide/09-testing-export-and-release#step-4-全书终极验收-checklist' },
              ],
            },
          ],
        },
        {
          text: '架构与决策参考',
          collapsed: false,
          items: [
            { text: '系统架构与数据流', link: '/reference/architecture' },
            { text: '关键架构决策 (ADR)', link: '/reference/design-decisions' },
            { text: '演进路线图 (Roadmap)', link: '/reference/roadmap' },
          ],
        },
        {
          text: '附录',
          collapsed: false,
          items: [
            { text: 'With AI 协作规范与模板', link: '/appendix/ai-collaboration' },
            { text: 'TS / Vue 3 关键语法速查', link: '/appendix/ts-vue-primer' },
            { text: '章节实验记录模板', link: '/appendix/lab-report-template' },
          ],
        },
      ],

      search: {
        provider: 'local',
      },

      outline: {
        level: [2, 3],
        label: '本页目录',
      },

      docFooter: {
        prev: '上一章',
        next: '下一章',
      },

      socialLinks: [{ icon: 'github', link: 'https://github.com/Auspiow/VuCode' }],
    },
  }),
)
