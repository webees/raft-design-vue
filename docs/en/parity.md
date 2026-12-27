# Parity baseline

**English** | [简体中文](../zh/parity.md)

What this port is measured against, how it is audited, and the floor a change
must not drop below. This file merges the former baseline and per-component
audit notes.

## Upstream

|               |                                            |
| ------------- | ------------------------------------------ |
| Repository    | `botiverse/raft-design`                    |
| Commit        | `828a97be86d57979b11c7499ac4893d2f4192d21` |
| Synced inputs | 221 files (`tooling/upstream/upstream.lock.json`) |

## Covered surface

| Check                                   | Result                                    |
| --------------------------------------- | ----------------------------------------- |
| Upstream component directories ported   | 118 / 118 (100%, 0 planned)               |
| Upstream public types exported          | 1142 / 1142                               |
| Ported `index.ts` entry points          | 118 / 118                                 |
| Planned upstream components             | none                                      |
| Untracked local component folders       | 0                                         |
| Recipe slots missing vs upstream        | 0                                         |
| Recipe class tokens missing vs upstream | 0 (multiset audit, per component)         |
| Local-only (Reka-equivalent) selectors  | documented in [Upstream sync](./upstream-sync.md) |

## Verification

```bash
bun run verify
```

Order: `check:parity → check:audit → check:behavior → check:recipes →
check:docs-links → check:static → check:lockfile → check:audit-state → lint →
typecheck → check:api → check:props → test:tooling → test → test:browser →
check:visual → build → measure:docs-first-paint → check:tree-shaking →
check:consumer-ssr → check:consumer-types → check:package-consumer`.

`check:parity` and `check:audit` enforce the stable component surface above.
`test:coverage` enforces 90% statements, 85% branches, 90% functions and 90%
lines. Test counts and source-line totals depend on the current working tree
and are intentionally not duplicated here. Delivery budgets are enforced by
`check:tree-shaking` and recorded below; re-measure other figures after changes:

```bash
bun run verify
bun run check:tree-shaking
bun run --cwd packages/ui test:coverage
bun run check:duplicates
bun run check:unused
find packages/ui/src \( -name '*.ts' -o -name '*.vue' \) \
  ! -name '*.test.ts' ! -name '*.generated.ts' ! -name 'auto-imports.d.ts' \
  ! -path '*/test/*' | xargs wc -l
bun run build
du -sk packages/ui/dist apps/docs/dist
```

### Visual parity

`check:visual` renders the 19 locked upstream `vcase` component compositions in
both light and dark themes (38 screenshots), using the manifest's compact
viewport and touch pointer. It rebuilds the isolated fixture app with Rsbuild,
waits for the locked fonts and layout, and compares pixels with the upstream
Chromium goldens for the exact locked commit. Each screenshot must stay within 0.5% of
changed pixels (channel tolerance 24) and 2 px of differing bounds.

The goldens live under the ignored upstream snapshot. Run `bun run fetch:upstream`
before this check; CI and the release workflow do that before `bun run verify`.
The script also validates that the local fixture list exactly matches the
locked `vcase.manifest.json`, so an upstream case cannot be added or removed
silently. It launches Chromium with the upstream `vcase` rendering flags
(`--force-color-profile=srgb`, `--font-render-hinting=none`,
`--disable-lcd-text`, `--disable-skia-runtime-opts`, `--hide-scrollbars`) so
font rasterization and scrollbars do not drift across hosts.

### Delivery budgets

The release review records these ceilings so size growth stays visible:

| Artifact                         | Recorded 2026-12-27             | Ceiling              |
| -------------------------------- | -------------------------------- | -------------------- |
| Library ESM (all exports)         | 1,125.7 kB raw / 271.6 kB gzip   | 420 kB gzip          |
| Published `styles.css`           | 435.1 kB raw / 65.6 kB gzip      | 80 kB gzip           |
| Docs build total                 | 4,652.8 kB raw / 1,608.6 kB gzip | 1,800 kB gzip        |
| Docs entry JS + CSS (first paint)| 1,118.7 kB JS / 73.8 kB CSS gzip | 1,300 kB gzip combined |
| Docs first paint (local Chromium)| FCP p50 164 ms / LCP p50 164 ms   | Measure only          |

The first-paint entry is the `lib-vue`, route and stylesheet assets referenced
by `apps/docs/dist/index.html`; fonts remain deferred.
First-paint timing is recorded separately in
`docs/evidence/performance/2026-12-27-docs-first-paint.json` for three local
Chromium 161 runs against uncompressed localhost HTTP on Darwin arm64. It is a
machine-local observation rather than a portable hard ceiling.

The library budget measures a production-minified independent Rsbuild consumer
that imports every public export with runtime dependencies externalized.
`check:tree-shaking`
also proves that TextSans, Button and the `wip` Button import stay below
20 kB gzip, FilterMenu stays below 60 kB, and published CSS stays below 80 kB.

## Audit method

Every component under `packages/ui/src/components` is checked on four axes:

```bash
bun run tooling/upstream/src/audit.ts          # exports, data-slots, literal classes
bun run tooling/upstream/src/audit-recipes.ts  # recipe class-string multisets
bun run check:parity                           # 118/118 ported, 0 planned
bun run check:api                              # upstream types resolvable
```

`audit.ts` reports `missingSlots`, `missingExports`, `missingClasses` and
`missingProps`; `--json` prints the machine-readable form. Only three kinds of
divergence are accepted:

1. **Headless attribute names** — Reka exposes `data-state` where Base UI uses
   `data-open` / `data-checked` / `data-pressed`. Recipes keep the upstream
   selector and add the Reka equivalent.
2. **CSS variables** — Reka's `--reka-*` variables are aliased to upstream
   names at the component boundary.
3. **Composition helpers** — where Reka merges positioner and popup, the
   positioner class goes on the outer element and the popup class on the inner
   `data-slot` element.

Anything else is a defect: a missing export, a missing `data-slot`, a utility
the theme never generated, or a drifted recipe string.

## Static audit

These checks are cheap and must stay clean (`bun run check:static` enforces the
source-pattern rules):

- every `v-for` has a `:key`
- no `as any`, `as never`, `@ts-ignore`, `TODO`, `FIXME`
- no `v-html`, `JSON.parse`, `localStorage` or `Math.random` in components
- every per-component `addEventListener` has a matching removal path
- no prop is mutated; no props destructured out of reactivity
- caller `class` reaches a component root exactly once
- caller `data-slot` wins over a component default
- every `defineEmits` entry is emitted, every declared prop is read
- every Markdown link resolves to an existing file and heading
  (`check:docs-links`)
- every tracked file is Biome-formatted (`bun run lint`)

## Component inventory

| Group          | Families                                                                 |
| -------------- | ------------------------------------------------------------------------ |
| Actions        | `Button`, `TextLink`, `KbdButton`, `IconTile`, `ToggleGroup`             |
| Display        | `Badge`, `Card`, `Avatar`, `Kbd`, `Status`, `Progress`, `Spinner`, `Skeleton`, `Separator`, `Text`, `InlineCode`, `Meter`, `FilterChip`, `SaveStatus` |
| Forms          | `Input`, `Label`, `Field`, `Checkbox`, `Switch`, `RadioGroup`, `Textarea`, `FormSection`, `InputGroup`, `SegmentedControl`, `Select`, `ChoiceList` |
| Content        | `CodeBlock`, `CopyableCode`, `Banner`, `EmptyState`, `Timeline`, `Markdown`, `FilePreview`, `Files` |
| Navigation     | `Tabs`, `Steps`, `AppRail`, `MobileNav`, `SearchTrigger`, `SearchShell`  |
| Overlays       | `Tooltip`, `Popover`, `DropdownMenu`, `ContextMenu`, `Dialog`, `AlertDialog`, `Drawer`, `Lightbox`, `Toast`, `NotificationCenter`, `AnnouncementDialog`, `PreviewCard`, `CoachMark`, `SelectionToolbar` |
| Data           | `Table`, `DescriptionList`, `ListRow`                                    |
| Layout         | `Resizable`, `ScrollArea`, `Panel`, `ConversationPanel`, `ProfilePanel`, `ThreadPanel`, `AppShell`, `WebTopBar` |
| Tasks          | `TasksPanel`, `TaskCard`, `TaskList`, `TaskBoard`, `TaskDnd*`, `TaskCompletionControl`, `TaskDrag*` |
| Messages       | `MessageItem`, `MessageList`, `MessageReplies`, `MessageEmbed`, `SystemMessage`, `MessageActionCard`, `MessageForwardedBundle`, `ActivityInbox`, `InboxItem`, `Composer` |
| Collaboration  | `CommentMargin`, `CommentCard`, `CommentEntry`, `CommentMarker`, `DragScope`, `Draggable`, `Droppable`, `DragLift`, `DropPlaceholder`, `PullToRefresh` |
| Identity       | `RaftLogo`, `RaftWordmark`, `RaftLogoLockup`                             |

The machine-readable list is `tooling/upstream/component-manifest.json`.
