import { expect, test } from "bun:test";
import {
  AUDIT_RULES_VERSION,
  AUDIT_SCHEMA_VERSION,
  inspectAuditState,
  reconcileAuditFiles,
  reviewExactFiles,
  validateAuditStateShape,
  type AuditSnapshot,
  type AuditState,
} from "./audit-state-lib";

const upstreamCommit = "a".repeat(40);
const firstHash = "1".repeat(64);
const secondHash = "2".repeat(64);
const describe = (_name: string, run: () => void) => run();

const baseState = (): AuditState => ({
  schemaVersion: AUDIT_SCHEMA_VERSION,
  rulesVersion: AUDIT_RULES_VERSION,
  upstreamCommit,
  tasks: [],
  files: [
    {
      path: "src/a.ts",
      sha256: firstHash,
      status: "reviewed",
      reviewedAt: "2026-01-01",
      issues: [],
    },
  ],
});

const snapshot = (files: string[], hashes: Map<string, string>): AuditSnapshot => ({
  upstreamCommit,
  files,
  hashes,
});

describe("audit state validation", () => {
  test("rejects invalid versions and duplicate or unsafe paths", () => {
    expect(validateAuditStateShape({}).errors.length).toBeGreaterThan(0);
    const state = baseState();
    state.files.push({
      path: "../outside.ts",
      sha256: firstHash,
      status: "reviewed",
      reviewedAt: "2026-01-01",
      issues: [],
    });
    state.files.push({
      path: "src/a.ts",
      sha256: firstHash,
      status: "reviewed",
      reviewedAt: "2026-01-01",
      issues: [],
    });
    const errors = validateAuditStateShape(state).errors;
    expect(errors).toContain("Duplicate audited path src/a.ts");
    expect(errors).toContain("files[1].path is not a safe relative path");
  });

  test("requires evidence for completed tasks", () => {
    const state = baseState();
    state.tasks.push({ id: "Q-1", priority: "P1", status: "done", evidence: [] });
    expect(validateAuditStateShape(state).errors).toContain("Done task Q-1 has no evidence");
  });

  test("validates operational queues and the complete audit-dimension set", () => {
    const ids = [
      "upstream-semantics",
      "public-api",
      "vue-behavior",
      "lifecycle",
      "accessibility",
      "cross-browser-mobile",
      "ssr-cross-window",
      "performance-size",
      "test-validity",
      "complexity",
      "tooling-generators",
      "dependency-license",
      "ci-release",
      "bilingual-documentation",
      "audit-tooling",
    ] as const;
    const dimensions = ids.map((id) => ({
      id,
      status: "covered" as const,
      scope: "repository",
      method: "automated gate",
      evidence: ["command exited 0"],
      untested: [],
      reopenWhen: "a relevant file changes",
    }));
    const queues = {
      A: [],
      B: [],
      C: [],
      D: [],
      E: [],
      F: [],
      G: [],
      H: [
        {
          id: "remote-ci",
          reason: "remote verification requires push authorization",
          requiredInput: "explicit push authorization",
          recoveryCommand: "gh run list",
        },
      ],
    };
    expect(validateAuditStateShape({ ...baseState(), queues, dimensions }).errors).toEqual([]);

    const blocker = queues.H[0]!;
    const missingRecovery = {
      ...queues,
      H: [
        {
          id: blocker.id,
          reason: blocker.reason,
          requiredInput: blocker.requiredInput,
        },
      ],
    };
    expect(
      validateAuditStateShape({
        ...baseState(),
        queues: missingRecovery,
        dimensions,
      }).errors,
    ).toContain("queues.H[0] must include requiredInput and recoveryCommand");

    const duplicateBlocker = {
      ...queues,
      A: [blocker],
    };
    expect(
      validateAuditStateShape({
        ...baseState(),
        queues: duplicateBlocker,
        dimensions,
      }).errors,
    ).toContain("Duplicate queue id remote-ci");

    const missingEvidence = structuredClone(dimensions);
    missingEvidence[0]!.evidence = [];
    expect(
      validateAuditStateShape({
        ...baseState(),
        queues,
        dimensions: missingEvidence,
      }).errors,
    ).toContain("Covered audit dimension upstream-semantics has no evidence");
  });

  test("rejects unsupported versions, zero commits, and incomplete waivers", () => {
    const wrongSchema = { ...baseState(), schemaVersion: -1 };
    const wrongRules = { ...baseState(), rulesVersion: AUDIT_RULES_VERSION - 1 };
    const zeroCommit = { ...baseState(), upstreamCommit: "0".repeat(40) };
    const invalidWaiver = {
      ...baseState(),
      waivers: [{ scope: "src/a.ts", reason: "", approvedBy: "", expiresWhen: "" }],
    };
    expect(validateAuditStateShape(wrongSchema).errors[0]).toContain("schemaVersion");
    expect(validateAuditStateShape(wrongRules).errors[0]).toContain("rulesVersion");
    expect(validateAuditStateShape(zeroCommit).errors).toContain(
      "upstreamCommit must be a non-zero 40-character lowercase SHA",
    );
    expect(validateAuditStateShape(invalidWaiver).errors).toContain("waivers[0].reason is missing");
  });
});

describe("audit state reconciliation", () => {
  test("detects changed and new files while preserving deleted entries for inspection", () => {
    const state = baseState();
    const current = snapshot(["src/b.ts"], new Map([["src/b.ts", firstHash]]));
    const inspection = inspectAuditState(state, current);
    expect(inspection.pending).toEqual([]);
    expect(inspection.errors).toContain("Removed (src/a.ts)");
    expect(inspection.errors).toContain("Unrecorded (src/b.ts)");

    const changed = inspectAuditState(
      state,
      snapshot(["src/a.ts"], new Map([["src/a.ts", secondHash]])),
    );
    expect(changed.pending).toEqual(["src/a.ts"]);

    const invalidSnapshot = inspectAuditState(state, {
      ...snapshot(["src/a.ts"], new Map([["src/a.ts", firstHash]])),
      upstreamCommit: "0".repeat(40),
    });
    expect(invalidSnapshot.errors).toContain(
      "Snapshot upstreamCommit must be a non-zero 40-character lowercase SHA",
    );
  });

  test("update mode removes deleted files and marks changed files pending", () => {
    const state = baseState();
    state.files.push({
      path: "src/deleted.ts",
      sha256: firstHash,
      status: "reviewed",
      reviewedAt: "2026-01-01",
      issues: [],
    });
    const current = snapshot(["src/a.ts"], new Map([["src/a.ts", secondHash]]));
    expect(reconcileAuditFiles(state, current)).toHaveLength(2);
    expect(reconcileAuditFiles(state, current, { preserveRemoved: false })).toEqual([
      { path: "src/a.ts", sha256: secondHash, status: "pending", issues: [] },
    ]);
  });

  test("review accepts exact files only", () => {
    const state = baseState();
    const current = snapshot(["src/a.ts"], new Map([["src/a.ts", firstHash]]));
    const result = reviewExactFiles(state, current, ["src/a.ts"], "2026-01-02");
    expect(result.errors).toEqual([]);
    expect(result.files[0]?.status).toBe("reviewed");
    const rejected = reviewExactFiles(state, current, ["src"], "2026-01-02");
    expect(rejected.errors).toContain("No audited file exactly matches: src");
    const wildcard = reviewExactFiles(state, current, ["src/*"], "2026-01-02");
    expect(wildcard.errors).toContain("No audited file exactly matches: src/*");
    const empty = reviewExactFiles(state, current, [], "2026-01-02");
    expect(empty.errors).toContain("At least one exact audited file is required");
  });
});
