# NOTICE

**English** | [简体中文](./docs/zh/licensing.md)

This project is an independent, unofficial Vue 3 port of the Raft Design
System. It is not affiliated with, endorsed by, or sponsored by Botiverse.
"Raft", the Raft logo and the Raft brand assets are trademarks or brand
property of their respective owners.

## Upstream

- Repository: https://github.com/botiverse/raft-design
- License: MIT (https://github.com/botiverse/raft-design/blob/main/LICENSE)
- Vendored design documentation, design tokens, themes, iconography recipes
  and CSS foundations are derived from the upstream repository.
- The exact upstream commit is pinned in `tooling/upstream/upstream.lock.json`.

The MIT license covers source code and documentation. It does not grant rights
to Raft trademarks, logos, illustration artwork, Agent character sprites,
reaction artwork, or other brand assets. Those upstream visual assets are not
included in this repository or its release artifacts. The compatibility
components use original neutral artwork authored for this port: a geometric
compatibility mark and status glyphs which are licensed with the port's source
code. Their historical public names are retained for API compatibility and do
not imply affiliation or endorsement.

## Third-party work

- Base UI (React) is the upstream component primitive. This port uses
  Reka UI (Vue) for equivalent headless behaviour.
- Space Grotesk and Space Mono are licensed under the SIL Open Font License
  1.1 and are consumed through Fontsource packages. The library build copies
  the upstream OFL notice into `dist/fonts/OFL.txt`.
- Tailwind CSS, Rsbuild, Rslib, Vue, Reka UI, tailwind-variants, clsx and
  tailwind-merge retain their respective licenses.

See `LICENSE` for the full text that applies to this repository.
