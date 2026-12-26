# @webees/raft-design-vue

**English** | [简体中文](./README.zh-CN.md)

Unofficial Vue 3 port of the [Raft Design System](https://github.com/botiverse/raft-design).
Not affiliated with Botiverse.

## Install

```bash
bun add @webees/raft-design-vue
# or: npm install @webees/raft-design-vue
# or: pnpm add @webees/raft-design-vue
```

Requires Vue 3.5+. Styles need Tailwind CSS v4 only if you compile your own
entry.

## Usage

```ts
import "@webees/raft-design-vue/styles.css";
import { Button, Card, CardHeader, CardTitle } from "@webees/raft-design-vue";
```

```vue
<Card>
  <CardHeader><CardTitle>Workspace</CardTitle></CardHeader>
  <Button variant="primary">Create</Button>
</Card>
```

Set `class="light"` or `class="dark"` plus an optional `data-theme`
(`boring`, `bots`, `critters`, `space`, `desk`, `food`, `quest`, `weather`,
`plants`, `spooky`) on `<html>`.

## What is inside

- 116 upstream component directories, 1116 exported types
- Tailwind v4 foundation, ten themes, bundled Space Grotesk / Space Mono
- Reka UI primitives with upstream recipe strings preserved
- Strict TypeScript declarations, `skipLibCheck: false` compatible
- ESM only, tree-shakeable, no global component registration

The full component inventory and parity numbers live in
[docs/en/parity.md](https://github.com/webees/raft-design-vue/blob/main/docs/en/parity.md).

## Browser support and accessibility

The required browser suite runs in Chromium through Playwright; CI also runs
Firefox and Safari/WebKit as additional evidence. CDP-only pointer and touch
cases are skipped outside Chromium, while layout, focus and keyboard cases run
on every engine. Keyboard, focus and ARIA behavior follows the upstream design
specifications, without a claim of full WCAG or assistive-technology
certification. See the repository's
[Getting started guide](https://github.com/webees/raft-design-vue/blob/main/docs/en/getting-started.md).

## Development

```bash
bun run build:tokens   # tokens.json + themes.json → CSS
bun run build:types    # vue-tsc declarations + normalization
bun run build          # ESM + CSS + declarations
```

Run these commands from a repository workspace; the published tarball omits the
source and build scripts.

`.vue` files use the `vue` auto-import preset; public types stay explicit.
Biome handles lint and formatting.

## License

MIT. See `LICENSE` and `NOTICE.md`. Upstream Raft brand assets, logos, Agent
sprites and Otter illustration files are not included; compatibility-named
components use original neutral artwork authored for this port.
