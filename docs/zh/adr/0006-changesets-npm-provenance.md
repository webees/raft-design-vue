# ADR 0006：使用 Changesets，并保留最小范围的 npm provenance 发布例外

[English](../../en/adr/0006-changesets-npm-provenance.md) | **简体中文**

- 状态：已接受
- 日期：2026-12-24

## 背景

工作区的开发与 CI 已 Bun 化，但当前 Changesets CLI 仍通过 npm 发布。npm
provenance 需要 npm CLI 与受支持的 Node 运行时；若静默切换到
`bun publish`，会丢失这项供应链证明。

## 决策

- **Changesets 3**（MIT）负责版本、变更日志、发布 PR。
- 本地、CI、`bun publish --dry-run` / `bun pm pack` 检查保持纯 Bun。
- 仅发布工作流安装 Node 22，并通过 Changesets 调用 npm 发布以保留 npm
  provenance；认证使用 GitHub secret 映射到 `NODE_AUTH_TOKEN`，未配置 secret
  时不执行发布。
- 依赖访问使用官方 npm registry，Actions 固定完整 commit SHA，并在发布前运行
  依赖审计。

## 影响

- 每个包的可见改动必须附带 Changeset，纯内部变更除外。
- Node/npm 例外只存在于受保护的发布任务，并在 README、贡献指南、架构文档与
  发布工作流注释中说明。
- 只有在 provenance 能力对齐并记录限制与批准后，才能在新 ADR 中迁移到纯 Bun
  发布。
