# ADR 0006: Use Changesets with a minimal npm provenance publish exception

**English** | [简体中文](../../zh/adr/0006-changesets-npm-provenance.md)

- Status: accepted
- Date: 2026-12-24

## Context

The workspace is Bun-only for development and CI, but the current Changesets
CLI publishes through npm. npm provenance requires the npm CLI and a supported
Node runtime; silently replacing it with `bun publish` would discard that
supply-chain attestation.

## Decision

- **Changesets 3** (MIT) owns versioning, changelog fragments, and release PRs.
- Local, CI, and `bun publish --dry-run`/`bun pm pack` checks remain Bun-only.
- Only the release workflow installs Node 22 and calls the Changesets publish
  path through npm to retain npm provenance. Authentication uses the
  configured GitHub secret mapped to `NODE_AUTH_TOKEN`; no publish occurs when
  the secret is absent.
- Registry access uses the official npm registry, actions are pinned to full
  commit SHAs, and dependency auditing runs before publish.

## Consequences

- Every package change requires a Changeset unless explicitly internal.
- The Node/npm exception is limited to the protected release job and is
  documented in README, contributing, architecture, and release workflow
  comments.
- A future migration to Bun-native publish is allowed only after provenance
  parity is verified and the limitation/approval is recorded in a new ADR.
