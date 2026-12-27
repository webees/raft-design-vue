# ADR 0004：使用 Reka UI、Tailwind CSS v4 与 tailwind-variants

[English](../../en/adr/0004-reka-tailwind-variants.md) | **简体中文**

- 状态：已接受
- 日期：2026-12-24

## 背景

上游 Raft 组件依赖 React/Base UI 行为与 Tailwind recipe。Vue 移植必须保持
键盘、焦点、portal、ARIA、样式与 recipe 深度，同时避免重新实现整套可访问性
原语。

## 决策

- 使用 **Reka UI 2.11**（MIT）提供无样式 Vue 3.5 交互原语，并沿用其 SSR 安全
  的 portal、焦点与方向行为。
- 使用 **Tailwind CSS v4.3**（MIT）与 **tailwind-variants 4**（MIT）保留
  上游 utility recipe、变体、slot 与类名优先级；`clsx` 与
  `tailwind-merge`（均为 MIT）负责确定性的调用方覆盖。
- 上游编译 CSS 只通过同步流水线更新；recipe 由 recipe audit 与 6 行/40 token
  重复门禁校验。依赖真实布局或焦点的运行时行为由浏览器测试举证。
- 所有依赖通过 `bun.lock` 锁定、来自官方 npm registry，并由
  `bun audit --audit-level=high` 覆盖。

## 影响

- 消费者直接使用编译后的 `styles.css`；只有从源码编译自定义入口时才需要
  Tailwind v4。
- Reka 原语减少重复的焦点循环、定位与 portal 代码。适配差异持续记录在
  parity 文档，并在 floating-ui 几何相关行为上增加浏览器测试。
- 样式工具属于库构建依赖，不是运行时框架；Tailwind 工具保留在开发依赖，
  不扩大发布 ESM API 的体积。
