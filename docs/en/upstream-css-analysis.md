# Raft CSS and raft-ui reuse analysis

**English** | [简体中文](../zh/upstream-css-analysis.md)

Conclusion: `raft.build` and `app.raft.build` both use **Tailwind CSS v4** and
the same in-house "square sticker / neo-brutalist" visual language. `raft-ui`
is open source under MIT; the current package is `@botiverse/raft-ui` (the old
`raft-ui` package still installs) in `botiverse/raft-design`. A Vue project
cannot reuse the React components directly, but it can reuse the design
tokens, CSS foundation and design docs with the MIT notice preserved.

## Evidence

### Site artifacts

These hashed URLs were seen during the initial investigation; they may
later be redeployed or removed, so treat them as dated evidence rather than
stable references.

- `https://raft.build/assets/main-77yWH4V8.css` (~683 KB) contains
  `@layer properties|theme|base|components|utilities`, `--tw-*` variables and
  the `--color-brutal-*` palette — the fingerprint of compiled Tailwind v4.
- `https://app.raft.build/assets/app-shell-VN-s0t2L.css` (~589 KB) contains
  the same `--tw-*` variables, layers and Raft tokens; the app entry also loads
  `vendor-raft-ui-*.js`.
- Both sites self-host Space Grotesk and Space Mono WOFF2 files instead of
  requesting Google Fonts at runtime.

### Upstream repository

- `botiverse/raft-design`: MIT, default branch `main`, described as
  "guidelines, design tokens and raft-ui".
- `packages/ui/package.json` at the pinned upstream commit:
  `@botiverse/raft-ui@0.120.6`, MIT, depending on
  `@base-ui/react`, `class-variance-authority`, `tailwind-merge`,
  `lucide-react` and `@dnd-kit/*`.
- `npm raft-ui@0.6.0` points at `botiverse/rui`, which GitHub redirects (301)
  to `botiverse/raft-design`: the same project under its old name.
- `NOTICE.md` states that code is MIT while the Raft logo, Agent sprites,
  reaction artwork and other brand assets are not.
- Issues are welcome, but code contributions are limited to collaborators:
  open source in license, not an open contribution model.

## Design system

- **Framework**: Tailwind CSS v4 (CSS-first `@theme`, `@utility`, `@source`),
  no `tailwind.config.js`.
- **Tokens**: `tokens.json` generates `foundation.css` / `themes.css`. Colors
  use OKLCH; the semantic layer covers `layer-*`, `fill-*`, `foreground-*`,
  `line-*`, `selected`, `brand` and status colors. Themes switch through a class
  or attribute on the root element.
- **Type**: Space Grotesk for human text, Space Mono for machine text (IDs,
  timestamps, code, shortcuts); Chinese falls back to PingFang SC / Source Han
  Sans.
- **Shape**: the square is the brand primitive — avatars, badges, steps and
  skeletons are square stickers. Only switches, radios and drag handles are
  fully round.
- **Lines and shadows**: 1px hairlines; 1.5px ink borders on controls, fields
  and stickers; stickers use hard offset shadows, not large blurred ones.
- **Layering**: canvas → card → popover get progressively lighter; light mode
  separates with lines, dark mode with luminance. Toasts and tooltips use the
  neutral `layer-hud`, not brand colors.
- **Color meaning**: yellow means "you / selected", pink is todo, cyan is the
  current item, orange is interruption, red is irreversible.
- **Component base**: React uses Base UI for accessibility behavior plus CVA
  and tailwind-merge for styling; the Vue port maps this to Reka UI.

## What can be reused

Directly reusable:

- Token and theme definitions from `tokens.json`, `foundation.css` and
  `themes.css` (keep the MIT notice).
- Tailwind v4 utility conventions, semantic color names, type and spacing
  scale.
- Interaction, accessibility and state specifications from the design docs.

Not licensed for unrestricted reuse:

- React component source from `@botiverse/raft-ui` (runtime and JSX are bound
  to React/Base UI and was ported rather than copied).
- Raft logo, Agent sprites, reaction artwork and other brand assets.
- Private or unpublished upstream fonts and images.

How this repository handles it:

- Components are rewritten with Vue 3 + Reka UI instead of forking React code.
- Tokens and base CSS are synced by `tooling/upstream` with the source commit
  and a SHA-256 manifest, so upstream changes stay traceable.
- Compatibility-named `RaftLogo`, `RaftWordmark` and `OtterIndicator` components
  use original neutral artwork authored for this port under the repository MIT
  license. Upstream Raft logo, Otter illustration, Agent sprite and reaction
  artwork files are not shipped; `NOTICE.md` records that boundary.

## Risks

- Upstream moves fast (the pinned snapshot is 0.120.6); component APIs and
  tokens can change, so always check the lock file and parity manifest.
- Tailwind CSS v4 is required only when compiling a custom entry. Consumers of
  the shipped `styles.css` do not need Tailwind installed.
- Copying upstream CSS requires keeping the MIT notice; brand assets are not
  MIT.
- `raft-ui` is open source at the license level, not an open contribution
  project.
