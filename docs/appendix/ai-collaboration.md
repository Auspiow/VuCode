---
title: With AI 协作规范与 Prompt 模板
description: 如何与 AI 高效结对构建真实前端项目：任务拆分、契约先行、边界限制与自动化验收。
---

# With AI 协作规范与 Prompt 模板

VuCode 的副标题是 **Learn Vue by building something real with AI**。把 AI 用成“架构加速器”而不是“不可控的黑盒生成器”，关键在于建立清晰的协作协议。

---

## 核心原则：四步结对循环

1. **人类定边界**：先写清楚这一步只改哪几个文件、输入输出类型是什么、不该动哪些模块。
2. **AI 写实现**：提供当前相关文件的上下文，让 AI 在契约内实现逻辑或补齐测试。
3. **工具做裁判**：先跑 `pnpm type-check` 与 `pnpm test`，不要靠肉眼猜测代码对不对。
4. **人类做审校**：检查是否引入双份状态、泄漏事件监听、硬编码样式或绕过类型检查（`any` / `as unknown as`）。

---

## 推荐 Prompt 模板

### 1. 纯函数 / 领域服务实现模板

```text
请帮我实现 `src/services/<name>.ts`。

## 已有类型契约
（粘贴 `src/types/project.ts` 中的相关接口）

## 目标函数签名
export function ...(...): ...

## 约束条件
- 纯 TypeScript 实现，禁止引入 Vue、DOM 或 `node:*` API。
- 必须兼容 `tsconfig.app.json` 中的 `noUncheckedIndexedAccess: true`，不要使用 `any`。
- 请同步在 `tests/<name>.test.ts` 中给出核心场景与边界场景的 Vitest 单测。
```

### 2. Vue 组件与样式实现模板

```text
请修改/创建 `src/components/<Name>.vue`。

## 组件接口
- Props: ...
- Emits / defineModel: ...

## 约束条件
- 保持视图层薄，不要在组件内直接做复杂数据解析或直接操作全局路由，事件交由父组件处理。
- 样式只能使用 `src/assets/styles/tokens.css` 中定义的 CSS 变量，禁止硬编码色值。
- 交互元素需具备基础键盘可访问性（`<button type="button">`、必要的 `aria-*`）。
- 不要修改本清单以外的文件。
```

### 3. 报错排查与重构模板

```text
执行 `pnpm type-check` / `pnpm test` 时出现如下错误：
（粘贴完整报错）

## 要求
- 先用 2–3 句话解释根因，不要直接改代码。
- 严禁通过添加 `any`、`@ts-ignore` 或删除测试断言来绕过错误。
```

---

## 高频 AI 反模式自查清单

在把 AI 的修改提交到 Git 前，重点检查这 6 项：

- [ ] **双份事实源**：是不是同时用 `ref` 和 `route.query` 存了同一份状态，又写 `watch` 互相同步？
- [ ] **忘记清理副作用**：`addEventListener`、`Worker`、`AbortController`、`setTimeout` 是否在 `onBeforeUnmount` / `onScopeDispose` 中清理？
- [ ] **异步竞态漏洞**：快速重复触发异步操作时，旧请求晚返回会不会覆盖新状态？
- [ ] **过度响应式**：大体积只读数据（项目文件、分析图谱）是否优先用了 `shallowRef`？
- [ ] **破坏分层**：`utils/` 或 `services/` 里有没有偷偷 `import` 了 Vue 组件或浏览器私有 API？
- [ ] **越界修改**：`git diff --stat` 里有没有 AI 顺手改坏的无关文件？
