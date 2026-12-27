# ADR 0004: Use Reka UI, Tailwind CSS v4, and tailwind-variants

**English** | [简体中文](../../zh/adr/0004-reka-tailwind-variants.md)

- Status: accepted
- Date: 2026-12-24

## Context

The upstream Raft components depend on React/Base UI behavior and Tailwind
recipes. The Vue port must preserve keyboard, focus, portal, ARIA, style, and
recipe depth without reimplementing an accessibility primitive stack.

## Decision

- **Reka UI 2.11** (MIT) supplies unstyled Vue 3.5 interaction primitives and
  inherits its SSR-safe portal, focus, and orientation behavior.
- **Tailwind CSS v4.3** (MIT) and **tailwind-variants 4** (MIT) preserve the
  upstream utility recipes, variants, slots, and class precedence. `clsx` and
  `tailwind-merge` (both MIT) resolve caller overrides deterministically.
- Upstream compiled CSS is vendored only through the sync pipeline; recipes are
  checked by the recipe audit and the 6-line/40-token duplicate gate. Runtime
  behavior receives real-browser evidence where layout or focus matters.
- All packages are pinned through `bun.lock`, sourced from the official npm
  registry, and covered by `bun audit --audit-level=high`.

## Consequences

- Consumers use the compiled `styles.css`; Tailwind v4 is only required when
  compiling a custom entry from source.
- Reka's primitive semantics reduce duplicated focus loops, positioning, and
  portal code. Known adapter differences remain documented in parity notes and
  receive browser tests when behavior depends on floating-ui geometry.
- The styling stack is a library/build dependency, not a runtime framework.
  Tailwind tooling stays in development dependencies and does not inflate the
  published ESM API.
