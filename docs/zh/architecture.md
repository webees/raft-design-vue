# 架构

[English](../en/architecture.md) | **简体中文**

## 仓库结构

```
packages/ui/          Vue 组件库、令牌、主题与编译样式
apps/docs/            Rsbuild 文档与组件画廊
tooling/upstream/     上游同步、锁文件、漂移报告、对齐审计
tests/                跨包消费者冒烟测试
design/               同步的上游 Markdown（只读，不翻译）
```

这是一个 Bun 单仓。每个包声明自己的依赖；根目录只负责脚本、共享
TypeScript 配置和锁文件。

## 纯 Bun 工具链

Bun 是唯一的包管理器与脚本运行器：仓库没有 `pnpm`、`npm install`、`npx`，
主 CI 也没有 `setup-node`。`bun run` 直接在 Bun 下执行 `rslib`、`rsbuild`、
`vue-tsc`、`tailwindcss`、`tsc`、`vitest` 的本地入口，
`packages/ui/scripts` 与 `apps/docs/scripts` 的维护脚本也一律用 `bun`
调用，而不是 `node`。

一个随上游同步的维护脚本
（`packages/ui/scripts/vendor-build-tokens.mjs`）保留了上游的
`#!/usr/bin/env node` 文件头与用法注释；仓库不会直接按该 shebang 执行它，
包脚本始终用 `bun` 调用，主 CI 工作流不安装也不依赖 Node。

唯一保留 npm 的地方是发布：release 工作流仍保留 `actions/setup-node`，
因为 `@changesets/cli` 对未发布的包会调用 `npm publish`，而且 npm
provenance（`NPM_CONFIG_PROVENANCE`）依赖该 CLI；Bun 1.4.4 的
`bun publish` 没有 provenance 选项。该发布流程使用 Node 22。本地开发、主 CI
工作流、构建与测试都不使用 npm。

## 构建流水线

`bun run build` 依次执行三段：

1. **令牌** — `tokens.json` + `themes.json` 生成 `foundation.css`、
   `themes.css` 和 Tailwind `@theme` 块。
2. **组件库** — Rslib 输出模块化 ESM，Vue SFC 由
   `@rsbuild/plugin-vue` 编译，`vue-tsc` 产出声明，再由
   `scripts/normalize-dts.mjs` 展平 Vue 声明辅助类型。
3. **文档** — Rsbuild 渲染 `design/` Markdown 与组件画廊。

只有第 2 步产出发布包；文档与测试消费的是同一份源码，因此文档构建
通过就是一次真实的集成校验。

## Vue 自动导入

`unplugin-auto-import` 通过 `vue` 预设接入 Rslib、Vitest 与文档构建：

```ts
AutoImport({ imports: ["vue"], dts: "src/auto-imports.d.ts" });
```

因此 SFC 与 TypeScript 模块都可直接使用 `ref`、`computed`、`useAttrs`、
`watch`、生命周期钩子等 Vue 运行时 API，无需 import。出现在公共 props
中的类型仍显式导入（`import type { Ref, VNode } from "vue"`），因为声明
产物需要模块级符号。

生成的 `src/auto-imports.d.ts` 需要提交，并由 Biome 排除。不要手改，
每次构建与测试都会重新生成。

`packages/ui/src` 下的所有文件都由该预设编译，因此重新加入运行时导入
属于应当清理的冗余。

### 组件自动导入（仅文档站）

`apps/docs` 另外接入 `unplugin-vue-components/rspack`。解析器把所有不是
Vue 内置组件（`Transition`、`KeepAlive` 等）、也不含点的 PascalCase 标签
映射到 `@webees/raft-design-vue` 包，因此可以删掉 `Gallery.vue` 里约
330 行的组件导入清单；旁边生成的 `components.d.ts` 供 `vue-tsc` 使用。

组件自动导入不进入 `packages/ui`。对外发布的库源码保持显式导入，让
tree-shaking、声明生成、barrel 导出与类型检查直接看到依赖图，不再增加一层
生成物。成员表达式标签（`<Text.Sans>`、`<Badge.Experimental>`）仍显式
导入，因为带点的名字不是合法的命名导入。

## Lint 与格式化

Biome 取代 ESLint 与 Prettier：

```bash
bun run lint      # biome check .
bun run format    # biome check --write .
```

`biome.json` 固定仓库原有风格（100 列、2 空格、双引号、分号、尾逗号），
并排除生成物、`design/`、同步 CSS 与 Tailwind 入口。

两处 Vue 例外是有意为之：

- 脚本级分析看不到模板使用，因此 `.vue` 关闭 `noUnusedVariables`、
  `noUnusedImports` 与 `useImportType`。Vue 代码以 `vue-tsc` 为准。
- 与上游 recipe 冲突的强观点规则（`noImportantStyles`、
  `noDescendingSpecificity`，以及对 `fit()` 误报的 `noFocusedTests`）关闭。

## 质量门禁

`bun run verify` 是唯一必需命令：

```
check:parity → check:audit → check:behavior → check:recipes → check:docs-links → check:static
→ check:lockfile → check:audit-state → lint → typecheck → check:api →
check:props → test:tooling → test → test:browser → check:visual → build →
measure:docs-first-paint → check:tree-shaking → check:consumer-ssr →
check:consumer-types → check:package-consumer
```

CI 只依赖 Bun 跑同一条链，并附加重复/未用代码检查、覆盖率与依赖审计
（`bun audit --audit-level=high`）；发布工作流要求 verify 通过。

## TypeScript

根配置启用 `strict`、`exactOptionalPropertyTypes`、
`noUncheckedIndexedAccess` 与 `verbatimModuleSyntax`。`vue-tsc` 检查 SFC，
`tsc` 检查工具与测试。公共类型由 `check:api`（1142 个导出）快照，props
由 `check:props` 快照。两者均通过 TypeScript 编译器 API 解析重导出和别名，
锁定上游快照缺失时直接失败。

## 生成文件

禁止手改：

```
packages/ui/src/component-props.generated.ts
packages/ui/src/foundation.css
packages/ui/src/themes.css
packages/ui/src/upstream-styles.css
packages/ui/src/tokens.json
packages/ui/src/themes.json
packages/ui/src/auto-imports.d.ts
apps/docs/src/components.d.ts
design/**
```

它们由令牌构建或上游同步产出。
