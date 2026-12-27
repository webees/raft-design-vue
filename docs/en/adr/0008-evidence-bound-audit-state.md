# ADR 0008: Bind audit evidence to effective inputs

**English** | [简体中文](../../zh/adr/0008-evidence-bound-audit-state.md)

- Status: accepted
- Date: 2026-12-27

## Context

A reviewed file hash alone does not prove that earlier review evidence still
applies. Upstream source, shared recipes, transitive local dependencies, locked
tools, generation scripts, or audit rules can change while the local file hash
stays the same. Legacy records without traceable provenance also cannot be
treated as fresh approval.

## Decision

- Each reviewed file records four SHA-256 input groups in addition to its local
  content hash: relevant upstream scope, dependency closure and lockfile,
  audit rules, and source/audit generators.
- Recalculation compares the groups separately. Any difference makes the file
  pending with explicit reasons. Unknown impact scope invalidates
  conservatively and never preserves reviewed state by default.
- Pending is absorbing until an explicit review is recorded. Re-running update
  cannot clear it.
- Schema v1 records migrate to pending while preserving prior status and
  metadata under `legacyReview`. The review CLI requires `--reviewed-by`, exact
  current paths, a matching upstream snapshot, and rechecks review inputs before
  atomically writing the ledger.
- Completed tasks that depend on pending files reopen. `integrity` checks only
  structural consistency and is not a substitute for the full check gate.

## Consequences

- Upstream and dependency changes reopen only mapped scopes where impact can be
  calculated, and broader scopes when the mapping is unknown.
- Historical approval cannot be inherited after this migration; every affected
  file needs a real current review or explicit waiver.
- The ledger and its producers become first-class quality-tested code rather
  than bookkeeping metadata.
