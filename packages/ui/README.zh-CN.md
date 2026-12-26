# @webees/raft-design-vue

[English](./README.md) | **简体中文**

[Raft Design System](https://github.com/botiverse/raft-design) 的非官方 Vue 3
移植版，与 Botiverse 无隶属关系。

## 安装

```bash
bun add @webees/raft-design-vue
# 或：npm install @webees/raft-design-vue
# 或：pnpm add @webees/raft-design-vue
```

需要 Vue 3.5+；只有自行编译样式入口时才需要 Tailwind CSS v4。

## 使用

```ts
import "@webees/raft-design-vue/styles.css";
import { Button, Card, CardHeader, CardTitle } from "@webees/raft-design-vue";
```

```vue
<Card>
  <CardHeader><CardTitle>Workspace</CardTitle></CardHeader>
  <Button variant="primary">创建</Button>
</Card>
```

在 `<html>` 上设置 `class="light"` 或 `class="dark"`，可选 `data-theme`
（`boring`、`bots`、`critters`、`space`、`desk`、`food`、`quest`、
`weather`、`plants`、`spooky`）。

## 内容

- 116 个上游组件目录，1116 个导出类型
- Tailwind v4 基础、十个主题、内置 Space Grotesk / Space Mono
- Reka UI 原语，保留上游 recipe 字符串
- 严格 TypeScript 声明，兼容 `skipLibCheck: false`
- 仅 ESM、可 tree-shaking、不注册全局组件

完整组件清单与对齐数字见
[docs/zh/parity.md](https://github.com/webees/raft-design-vue/blob/main/docs/zh/parity.md)。

## 浏览器支持与可访问性

必需的浏览器测试通过 Playwright 在 Chromium 中运行；CI 还会运行 Firefox 与
Safari/WebKit 作为补充证据。仅依赖 CDP 的指针与触摸用例会在其他引擎跳过，
布局、焦点与键盘用例则在所有引擎运行。键盘、焦点与 ARIA 行为遵循上游设计
规范，但不宣称完整符合 WCAG 或辅助技术认证。详见仓库的
[入门指南](https://github.com/webees/raft-design-vue/blob/main/docs/zh/getting-started.md)。

## 开发

```bash
bun run build:tokens   # tokens.json + themes.json → CSS
bun run build:types    # vue-tsc 声明 + 归一化
bun run build          # ESM + CSS + 声明
```

这些命令需在仓库工作区运行；发布 tarball 不包含源码与构建脚本。

`.vue` 文件使用 `vue` 自动导入预设；公共类型保持显式导入。Biome 负责
lint 与格式化。

## 许可证

MIT。见 `LICENSE` 与 `NOTICE.md`。不包含上游 Raft 品牌素材、logo、
Agent sprites 与 Otter 插画文件；兼容命名的组件使用本移植原创的中性素材。
