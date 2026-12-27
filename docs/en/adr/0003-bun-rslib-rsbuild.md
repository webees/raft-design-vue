# ADR 0003: Use Bun with Rslib and Rsbuild at separate boundaries

**English** | [简体中文](../../zh/adr/0003-bun-rslib-rsbuild.md)

- Status: accepted
- Date: 2026-12-24

## Context

The repository ships a Vue component library plus a documentation application.
They need different output shapes: a tree-shakeable ESM library with generated
declarations, and an application bundle with MDX/content pages and static
assets. Local development and CI must also work without Node in `PATH`.

## Decision

- **Bun 1.4.4** is the only package manager and workspace script runner. The
  committed `bun.lock` is installed with `--frozen-lockfile`; source code uses
  web standards and guarded `node:` APIs, never Bun-only runtime APIs.
- **Rslib 1.0** builds `packages/ui` as modular ESM so consumer bundlers can
  remove unused component modules, while CSS and declarations remain separate
  artifacts. **Rsbuild 2** builds `apps/docs` as an application.
- Both builds consume the shared `auto-imports.preset.ts`. Only Vue APIs are
  auto-imported; library components stay explicit imports and are not hidden
  behind component-magic generation. `unplugin-auto-import` supports the Vue
  3.5 compiler API with fewer imports without changing the public component
  graph.
- Verified package metadata uses the official npm registry. Bun is MIT,
  Rslib is MIT, Rsbuild/core is MIT, and `unplugin-auto-import` is MIT; all are
  pinned in the lockfile and audited in CI.

## Consequences

- Development, tests, builds, and docs work with Bun alone. The npm provenance
  release exception is isolated in ADR 0006.
- Consumer packages do not inherit the repository's Node engine requirement.
- A library bundler remains separate from the docs application, avoiding
  app-only globals or browser loaders in the published ESM output.
- Modular output keeps consumer bundles small; `check:tree-shaking` exercises
  root and `wip` imports through Rsbuild and enforces library/CSS budgets.
