# ADR 0005：强化静态质量门禁与真实浏览器证据

[English](../../en/adr/0005-browser-static-quality.md) | **简体中文**

- 状态：已接受
- 日期：2026-12-24

## 背景

jsdom 无法观察真实布局几何、pointer capture、焦点陷阱、真实
ResizeObserver 行为或浏览器滚动；源码静态审计也容易遗漏未使用导出、重复
实现与 hydration 不一致。

## 决策

- **Biome 2.6**（MIT OR Apache-2.0）是唯一格式化与 lint 工具，不安装 ESLint
  或 Prettier；其配置随仓库提交并在每次门禁运行。
- **Vitest 5**（MIT）负责单元测试与 V8 覆盖率；**Playwright 1.66**
  （Apache-2.0）配合 `@vitest/browser-playwright` 提供真实 Chromium 测试，
  覆盖布局、焦点、指针、键盘、portal、滚动与触摸。
- CI 显式安装 Chromium，运行浏览器套件、语句 90%、分支 85%、函数 90%、行
  90% 的覆盖率门槛、`knip` 与 6 行/40 token 的 `jscpd` 门禁。Playwright 与
  Vitest 仅属于开发依赖，不进入发布包。
- 构建前后运行包级检查，包括严格消费者类型编译与构建产物根入口 SSR 冒烟。

## 影响

- Chromium 仍是必需验证引擎；CI 另外运行 Firefox 与 Safari/WebKit 补充矩阵，
  仅依赖 CDP 的指针与触摸用例会在 Chromium 之外跳过。
- 浏览器测试比 jsdom 慢，但为滚动、拖拽、焦点和响应式不变量提供必要证据；
  单元测试继续作为快速反馈回路。
- 新依赖通过 `bun.lock` 固定、由 CI 审计，并排除在运行时 peer dependency 之外。
