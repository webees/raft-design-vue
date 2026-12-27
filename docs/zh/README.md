# Raft Design Vue 文档

[English](../en/README.md) | **简体中文**

[Raft Design System](https://github.com/botiverse/raft-design) 的非官方 Vue 3 移植版，
与 Botiverse 无隶属关系。

## 指南

| 文档                                        | 内容                                                     |
| ------------------------------------------- | -------------------------------------------------------- |
| [快速开始](./getting-started.md)            | 安装、渲染、主题、SSR 与 Tailwind 配置                   |
| [架构](./architecture.md)                   | 单仓结构、构建流水线、自动导入与工具链                   |
| [上游同步](./upstream-sync.md)              | 锁定提交、同步流程、对齐规则与已知差异                   |
| [对齐基线](./parity.md)                     | 审计方法、复测命令与组件分组                             |
| [性能基线](./performance.md)                | 真实浏览器虚拟化预算与带日期证据                         |
| [可访问性](./accessibility.md)              | 自动化证据、扫描边界与未验证项                           |
| [Raft CSS 分析](./upstream-css-analysis.md) | raft.build 使用了什么、raft-ui 能否复用、许可证边界      |
| [贡献指南](./contributing.md)               | 本地开发、移植规则、质量门禁与 DCO                       |
| [行为准则](./code-of-conduct.md)            | 社区标准与私有报告渠道                                 |
| [安全策略](./security.md)                   | 支持版本与漏洞上报                                       |
| [ADR 0001](./adr/0001-upstream-sync.md)     | 为什么锁定上游、只同步规范输入                           |
| [ADR 0002](./adr/0002-typescript-declarations.md) | 为什么为严格消费者归一化声明输出                   |
| [ADR 0003](./adr/0003-bun-rslib-rsbuild.md) | 为什么 Bun、Rslib 与 Rsbuild 各自负责什么边界        |
| [ADR 0004](./adr/0004-reka-tailwind-variants.md) | 为什么使用 Reka UI 与 Tailwind recipe 支撑组件     |
| [ADR 0005](./adr/0005-browser-static-quality.md) | 为什么必须使用 Biome、Vitest 与 Chromium 证据      |
| [ADR 0006](./adr/0006-changesets-npm-provenance.md) | 为什么 Changesets 保留最小范围的 npm 发布例外     |
| [ADR 0007](./adr/0007-library-scope.md) | 为什么组件库不捆绑应用层框架                      |
| [ADR 0008](./adr/0008-evidence-bound-audit-state.md) | 为什么审计结论必须绑定实际输入和来源             |

## 项目事实

- Vue 3.5、Reka UI、Tailwind CSS v4、Rslib、Bun 1.4.4
- 使用 Biome 做 lint 与格式化，不再使用 ESLint / Prettier
- `.vue` 文件中的 Vue API 自动导入（`src/auto-imports.d.ts`）
- `bun run verify` 是唯一门禁：对齐、上游审计、行为、recipe、文档链接、
  静态、lockfile 与审计台账、Biome、类型、API 面、属性快照、工具测试、
  单元与浏览器测试、构建、tree-shaking、SSR 与消费者检查
