# Getting started

**English** | [简体中文](../zh/getting-started.md)

## Requirements

- Vue 3.5+
- Tailwind CSS v4 if you compile styles yourself

Repository development, CI verification and library builds use Bun >= 1.4.4
and do not require Node.js. The release workflow uses Node 22 for npm
publication and provenance.

## Browser and accessibility

The required browser suite runs in Chromium through Playwright; CI also runs
Firefox and Safari/WebKit as additional evidence. CDP-only pointer and touch
cases are skipped outside Chromium, while layout, focus and keyboard cases run
on every engine. Install another engine locally with
`bunx playwright install firefox` or `bunx playwright install webkit`, then run
`bun run --cwd packages/ui test:browser:firefox` or
`bun run --cwd packages/ui test:browser:webkit`. Keyboard, focus and ARIA
behavior follows the [upstream accessibility specification](../../design/foundations/accessibility.md),
without a claim of full WCAG or assistive-technology certification. Include
browser, operating-system and assistive-technology versions in issue reports.
The same browser run executes axe-core WCAG A/AA rule scans over representative
components and open overlay surfaces (dialog, dropdown menu, select listbox,
popover), and checks the 24px pointer target of compact controls; the scans are
a regression net, not a certification. See [Accessibility](./accessibility.md)
for the automated evidence, scan limits and what is not verified.

## Install

```bash
bun add @webees/raft-design-vue
# or: npm install @webees/raft-design-vue
# or: pnpm add @webees/raft-design-vue
```

The package ships compiled ESM, Vue type declarations and the generated
stylesheet. Consumers do not need Rslib, Reka UI or the auto-import plugin.

For right-to-left layouts, set `dir="rtl"` on the document root and give the
application-level `ThemeProvider` the same `dir` value so Reka primitives use
the matching keyboard and popup orientation.

## Styles

```ts
import "@webees/raft-design-vue/styles.css";
```

The stylesheet contains the Tailwind v4 foundation, all semantic tokens, the
ten upstream themes and the font faces. It is a compiled artifact; do not edit
it by hand.

If you build your own Tailwind v4 entry, import the generated stylesheet and
let Tailwind scan the package's published files:

```css
@import "@webees/raft-design-vue/styles.css";
@source "../node_modules/@webees/raft-design-vue";
```

## Render

```vue
<script setup lang="ts">
import { Button, Card, CardHeader, CardTitle } from "@webees/raft-design-vue";
</script>

<template>
  <Card>
    <CardHeader>
      <CardTitle>Workspace</CardTitle>
    </CardHeader>
    <Button variant="primary">Create</Button>
  </Card>
</template>
```

Components are imported explicitly. The library does not register global
components, so tree-shaking works with any bundler.

## Theme

```html
<html class="light" data-theme="boring"></html>
```

- `class="light"` / `class="dark"` selects the color mode.
- `data-theme` selects `boring`, `bots`, `critters`, `space`, `desk`, `food`,
  `quest`, `weather`, `plants` or `spooky`.
- Omit `data-theme` to use the default frame.

The theme can be changed at runtime; all tokens are CSS custom properties.

## SSR and Nuxt

The library is SSR-safe: no component touches `window` during setup. Register
the stylesheet in your app entry, not inside a component.

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  css: ["@webees/raft-design-vue/styles.css"],
});
```

Id generation uses Vue's `useId`, so server and client markup match.

## TypeScript

All public props, emits, slots and variant unions are exported. Strict mode,
`exactOptionalPropertyTypes` and `noUncheckedIndexedAccess` are supported.

```ts
import type { ButtonProps, ButtonVariant } from "@webees/raft-design-vue";
```

## Next

- [Architecture](./architecture.md)
- [Upstream sync](./upstream-sync.md)
- [Parity baseline](./parity.md)
