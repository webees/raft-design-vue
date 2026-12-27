# 贡献指南

[English](../../CONTRIBUTING.md) | **简体中文**

感谢参与 Raft 的 Vue 移植。

## 本地开发

```bash
bun install
bunx playwright install chromium # 最小 Linux 运行器加 --with-deps
bun run fetch:upstream # 锁定上游源码与视觉基线
bun run dev       # 文档画廊 http://localhost:3000
bun run verify    # 完整门禁
```

参与本项目受[行为准则](./code-of-conduct.md)约束。安全漏洞与敏感行为举报
使用 GitHub 私有报告渠道，详见[安全策略](./security.md)。

## 仓库结构

```
apps/docs          Rsbuild + Vue 文档站
design/            同步的上游设计文档（只读）
packages/ui        Vue 组件库与生成的令牌
tooling/upstream   同步、锁文件、漂移报告、对齐清单
```

## 移植组件

1. 上游同步在 `tooling/upstream/component-manifest.json` 新增 `planned`
   条目后，选择该组件。当前锁定快照的 118 个组件均已移植。
2. 在 `tooling/upstream/.work/` 的锁定快照中阅读上游源码与 Markdown 文档。
3. 先移植 recipe：复制变体名、类名字符串与 data 属性，绝不重命名上游变体。
4. 用 Vue SFC 与插槽实现，替代 React 的 `children`/render props；把 Base UI
   行为映射到 Reka UI，并记录无法避免的 API 差异。
5. `.vue` 与 `.ts` 源码都不写 Vue 运行时 import，由 `vue` 自动导入预设提供；公共类型
   仍显式导入。
6. 补测试：渲染、变体、事件、禁用/加载状态、可访问性属性。
7. 在 `apps/docs` 添加画廊条目。
8. 将清单状态改为 `ported` 并添加 Changeset。

## 质量门禁

```bash
bun run verify
```

链路为：对齐、上游审计、行为与 recipe 检查、文档链接、静态审计、lockfile
与审计台账、Biome、`vue-tsc`、API 面、props 快照、工具测试、Vitest、
Chromium 浏览器测试、38 张截图视觉对齐、生产构建、tree-shaking、构建入口
SSR 冒烟、消费者类型与包消费者检查。CI 还会执行重复/未用代码检查、覆盖率
与依赖审计。PR 必须全绿。

必需的浏览器测试通过 Playwright 在 Chromium 中运行；CI 还会运行 Firefox 与
Safari/WebKit 作为补充证据。仅依赖 CDP 的指针与触摸用例会在其他引擎跳过，
布局、焦点与键盘用例则在所有引擎运行。可访问性行为遵循上游设计规范，
但不宣称完整符合 WCAG 或辅助技术认证。`src/test/accessibility.browser.test.ts`
用 axe-core 的 WCAG A/AA 规则扫描代表性组件与打开的上层界面（对话框、下拉菜单、
选择列表、气泡卡片），并断言紧凑控件的 24px 指针目标；自动扫描只是回归防线。

常用子集：

```bash
bun run lint
bun run typecheck
bun run test
cd packages/ui && bunx vitest run src/components/<name>
bun run --cwd packages/ui test:browser
bun run --cwd packages/ui test:browser:firefox
bun run --cwd packages/ui test:browser:webkit
bun run check:visual
```

## 文件审计台账

`tooling/quality/audit-state.json` 把每个已审文件绑定到本地哈希与四类附加输入：
相关上游范围、直接/传递本地依赖及锁定依赖集合、审计规则、源码与审计生成器。
`bun run --cwd tooling/quality update` 只负责对账并重新打开受影响任务，不会自动
把 pending 文件签收为已审。

只对实际检查过的精确文件执行审查，并明确提供来源：

```bash
bun run --cwd tooling/quality audit-state.ts \
  --reviewed-by "<身份与审查来源>" \
  --review path/to/file
```

CLI 会拒绝通配符、过期上游快照、缺失审查者、审查命令字符串，以及签名前发生变化的输入。schema
v1 记录会迁为 pending，并把旧状态保存在 `legacyReview` 中；仅凭日期或历史命令
字符串不能作为审查证明。`integrity` 只检查结构完整性，不能替代完整的 `check`。

## 上游同步

```bash
bun run sync:upstream --ref main
```

该命令更新 `tooling/upstream/upstream.lock.json`、重新生成 CSS、刷新文档镜像、
重写内部链接并输出上游新增内容。审阅 diff、移植新增项后提交。禁止手改
同步文件；`bun run check:docs-links` 会校验它们指向的链接。

## 提交与发布

- 使用 Conventional Commits（`feat:`、`fix:`、`docs:`、`chore:`）。
- 用户可见变更添加 Changeset：`bun run changeset`。
- 每次提交使用 `git commit -s` 签署 DCO 1.1。
- `main` 受保护：禁止删除、禁止强推、必须走 PR（仓库管理员保留发布绕过）。
- 发布由 release 工作流在 verify 通过后从 `main` 切出。工作流仅在配置了
  `NPM_TOKEN` 时执行 npm 发布；未配置时仍会打版本并开 release PR，但跳过
  发布并以 warning 提示，不再判定为失败。发布阶段为 npm provenance 使用
  Node 22；本地开发与 `bun run verify` 仍只依赖 Bun。
- `changeset-release/main` 的 PR 只改版本号与 changelog，其 PR CI job 会跳过；
  push 到 `main` 的那次运行会验证同一提交。

## 代码风格

- Biome 是 lint 与格式化的唯一权威。
- Biome 的脚本级分析看不到模板使用，`.vue` 的未使用/类型导入规则以
  `vue-tsc` 为准。
- 使用 `<script setup lang="ts">`，props 与 emits 必须带类型。
- 受控对齐封装保持显式 `modelValue` / `update:modelValue`；只有
  `defineModel` 的局部状态语义与上游契约一致时才使用。
- 组件由令牌驱动，禁止硬编码颜色。
- 禁止手改生成物（`*.generated.ts`、`foundation.css`、`themes.css`、
  `upstream-styles.css`、`tokens.json`、`themes.json`、`auto-imports.d.ts`、
  `apps/docs/src/components.d.ts`、`design/**`）。
