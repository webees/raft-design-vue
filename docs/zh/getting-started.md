# 快速开始

[English](../en/getting-started.md) | **简体中文**

## 环境要求

- Vue 3.5+
- 若自行编译样式，需要 Tailwind CSS v4

本仓库开发、CI 验证与库构建使用 Bun >= 1.4.4，不需要 Node.js。发布工作流
为 npm 发布与 provenance 使用 Node 22。

## 浏览器与可访问性

必需的浏览器测试通过 Playwright 在 Chromium 中运行；CI 还会运行 Firefox 与
Safari/WebKit 作为补充证据。仅依赖 CDP 的指针与触摸用例会在其他引擎跳过，
布局、焦点与键盘用例则在所有引擎运行。可在本地用
`bunx playwright install firefox` 或 `bunx playwright install webkit` 安装其他引擎，
再运行 `bun run --cwd packages/ui test:browser:firefox` 或
`bun run --cwd packages/ui test:browser:webkit`。键盘、焦点与 ARIA 行为遵循
[上游可访问性规范](../../design/foundations/accessibility.md)，但不宣称完整
符合 WCAG 或辅助技术认证。提交 issue 时请附浏览器、操作系统与辅助技术版本。
同一浏览器测试还会用 axe-core 的 WCAG A/AA 规则扫描代表性组件与打开的上层界面
（对话框、下拉菜单、选择列表、气泡卡片），并检查紧凑控件的 24px 指针目标；
这些扫描是回归防线，不是可访问性认证。自动化证据、扫描边界与未验证项见
[可访问性](./accessibility.md)。

## 安装

```bash
bun add @webees/raft-design-vue
# 或：npm install @webees/raft-design-vue
# 或：pnpm add @webees/raft-design-vue
```

包内提供编译后的 ESM、Vue 类型声明和生成好的样式表。使用方不需要
Rslib、Reka UI 或自动导入插件。

## 样式

```ts
import "@webees/raft-design-vue/styles.css";
```

样式表包含 Tailwind v4 基础、全部语义令牌、十个上游主题与字体。它是
生成产物，不要手改。

如果使用自己的 Tailwind v4 入口，请导入生成的样式表，并让 Tailwind 扫描
发布包内的文件：

```css
@import "@webees/raft-design-vue/styles.css";
@source "../node_modules/@webees/raft-design-vue";
```

## 渲染

```vue
<script setup lang="ts">
import { Button, Card, CardHeader, CardTitle } from "@webees/raft-design-vue";
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Workspace</CardTitle>
    </CardHeader>
    <Button variant="primary">创建</Button>
  </Card>
</template>
```

组件采用显式导入，不注册全局组件，任何打包器都能做 tree-shaking。

右到左布局请在文档根元素设置 `dir="rtl"`，并给应用级 `ThemeProvider` 传入相同的
`dir`，让 Reka 基础组件使用一致的键盘与弹层方向。

## 主题

```html
<html class="light" data-theme="boring"></html>
```

- `class="light"` / `class="dark"` 控制明暗模式。
- `data-theme` 可选 `boring`、`bots`、`critters`、`space`、`desk`、`food`、
  `quest`、`weather`、`plants`、`spooky`。
- 省略 `data-theme` 使用默认框架主题。

所有令牌都是 CSS 自定义属性，可在运行时切换。

## SSR 与 Nuxt

库对 SSR 安全：组件在 setup 阶段不访问 `window`。样式在应用入口引入，
不要放进组件。

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  css: ["@webees/raft-design-vue/styles.css"],
});
```

ID 生成使用 Vue 的 `useId`，服务端与客户端标记一致。

## TypeScript

所有公开 props、emits、slots 与变体联合类型均已导出，支持 strict、
`exactOptionalPropertyTypes` 与 `noUncheckedIndexedAccess`。

```ts
import type { ButtonProps, ButtonVariant } from "@webees/raft-design-vue";
```

## 下一步

- [架构](./architecture.md)
- [上游同步](./upstream-sync.md)
- [对齐基线](./parity.md)
