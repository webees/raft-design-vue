# ADR 0003：按边界分别使用 Bun、Rslib 与 Rsbuild

[English](../../en/adr/0003-bun-rslib-rsbuild.md) | **简体中文**

- 状态：已接受
- 日期：2026-12-24

## 背景

仓库同时交付 Vue 组件库与文档应用。两者输出形态不同：组件库需要可
tree-shake 的 ESM、编译后 CSS 和声明文件；文档应用需要页面内容、静态资源与
应用级打包。本地开发和 CI 还必须在 `PATH` 中没有 Node 时运行。

## 决策

- **Bun 1.4.4** 作为唯一包管理器与工作区脚本运行器。提交的 `bun.lock` 使用
  `--frozen-lockfile` 安装；源码使用 Web 标准与带守卫的 `node:` API，不依赖
  Bun 专有运行时 API。
- **Rslib 1.0** 将 `packages/ui` 构建为模块化 ESM，让消费者打包器可移除未使用
  的组件模块，同时将 CSS 与声明文件作为独立产物；
  **Rsbuild 2** 将 `apps/docs` 构建为应用。
- 两者共享 `auto-imports.preset.ts`。仅自动导入 Vue API；库组件保持显式导入，
  不通过组件魔法生成隐藏依赖。`unplugin-auto-import` 减少 Vue 3.5 编译器 API
  的样板，同时保持公开组件图不变。
- 包元数据使用官方 npm registry。Bun、Rslib、Rsbuild/core 与
  `unplugin-auto-import` 均为 MIT 许可，版本锁定在 lockfile 并由 CI 审计。

## 影响

- 开发、测试、构建和文档只依赖 Bun；npm provenance 的发布例外单独记录在
  ADR 0006。
- 消费者包不会继承仓库的 Node engine 要求。
- 库构建器与文档应用分离，避免应用专用全局变量或加载器进入发布的 ESM。
- 模块化输出可缩小消费者产物；`check:tree-shaking` 通过 Rsbuild 验证根入口与
  `wip` 入口，并强制执行库与 CSS 体积预算。
