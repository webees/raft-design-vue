import { expect, test } from "bun:test";
import {
  AUDIT_RULES_VERSION,
  AUDIT_SCHEMA_VERSION,
  inspectAuditState,
  migrateAuditState,
  reconcileAuditTasks,
  reconcileAuditFiles,
  reviewExactFiles,
  validateAuditStateShape,
  verifyCurrentReviewInputs,
  type AuditFileInputs,
  type AuditSnapshot,
  type AuditState,
} from "./audit-state-lib";

const upstreamCommit = "a".repeat(40);
const firstHash = "1".repeat(64);
const secondHash = "2".repeat(64);
const describe = (_name: string, run: () => void) => run();
const inputs = (overrides: Partial<AuditFileInputs> = {}): AuditFileInputs => ({
  rules: "3".repeat(64),
  upstream: "4".repeat(64),
  dependencies: "5".repeat(64),
  generators: "6".repeat(64),
  ...overrides,
});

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
      reviewedBy: "independent test review",
      inputs: inputs(),
      issues: [],
    },
  ],
});

const snapshot = (
  files: string[],
  hashes: Map<string, string>,
  inputMap = new Map(files.map((file) => [file, inputs()])),
): AuditSnapshot => ({
  upstreamCommit,
  files,
  hashes,
  inputs: inputMap,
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
      reviewedBy: "independent test review",
      inputs: inputs(),
      issues: [],
    });
    state.files.push({
      path: "src/a.ts",
      sha256: firstHash,
      status: "reviewed",
      reviewedAt: "2026-01-01",
      reviewedBy: "independent test review",
      inputs: inputs(),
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
  test("keeps an unchanged, input-equivalent reviewed file current", () => {
    const state = baseState();
    const current = snapshot(["src/a.ts"], new Map([["src/a.ts", firstHash]]));
    const inspection = inspectAuditState(state, current);

    expect(inspection).toEqual({ errors: [], pending: [], pendingReasons: {} });
    expect(reconcileAuditFiles(state, current)).toEqual(state.files);
  });

  test("invalidates reviewed files when the upstream snapshot changes", () => {
    const state = baseState();
    const current = snapshot(
      ["src/a.ts"],
      new Map([["src/a.ts", firstHash]]),
      new Map([["src/a.ts", inputs({ upstream: "7".repeat(64) })]]),
    );
    const changedUpstream = { ...current, upstreamCommit: "b".repeat(40) };
    const reconciled = reconcileAuditFiles(state, changedUpstream);
    const updated: AuditState = {
      ...state,
      upstreamCommit: changedUpstream.upstreamCommit,
      files: reconciled,
    };
    const inspection = inspectAuditState(updated, changedUpstream);

    expect(inspection.errors).toEqual([]);
    expect(inspection.pending).toEqual(["src/a.ts"]);
    expect(reconciled[0]?.status).toBe("pending");
  });

  test("a second update never clears a pending invalidation", () => {
    const state = baseState();
    const current = snapshot(
      ["src/a.ts"],
      new Map([["src/a.ts", firstHash]]),
      new Map([["src/a.ts", inputs({ upstream: "7".repeat(64) })]]),
    );
    const changedUpstream = { ...current, upstreamCommit: "b".repeat(40) };
    const first = reconcileAuditFiles(state, changedUpstream);
    const second = reconcileAuditFiles(
      { ...state, upstreamCommit: changedUpstream.upstreamCommit, files: first },
      changedUpstream,
    );

    expect(first[0]?.status).toBe("pending");
    expect(second[0]?.status).toBe("pending");
  });

  test("updates pending hashes without clearing the pending status", () => {
    const pendingState: AuditState = {
      ...baseState(),
      files: [
        {
          path: "src/a.ts",
          sha256: firstHash,
          status: "pending",
          invalidationReasons: ["awaiting current review"],
          issues: [],
        },
      ],
    };
    const current = snapshot(["src/a.ts"], new Map([["src/a.ts", secondHash]]));
    const reconciled = reconcileAuditFiles(pendingState, current);

    expect(reconciled[0]).toMatchObject({
      path: "src/a.ts",
      sha256: secondHash,
      status: "pending",
      invalidationReasons: ["awaiting current review"],
    });
  });

  test("dependency, generator, and rule input changes invalidate reviewed evidence", () => {
    const state = baseState();
    const current = snapshot(
      ["src/a.ts"],
      new Map([["src/a.ts", firstHash]]),
      new Map([
        [
          "src/a.ts",
          inputs({
            rules: "7".repeat(64),
            dependencies: "8".repeat(64),
            generators: "9".repeat(64),
          }),
        ],
      ]),
    );
    const reconciled = reconcileAuditFiles(state, current);
    const inspection = inspectAuditState(state, current);

    expect(reconciled[0]?.status).toBe("pending");
    expect(reconciled[0]?.invalidationReasons).toEqual([
      "Audit rules version changed",
      "Direct, transitive, or locked dependencies changed",
      "Audit or source generators changed",
    ]);
    expect(inspection.pending).toEqual(["src/a.ts"]);
    expect(inspection.pendingReasons["src/a.ts"]).toContain(
      "Direct, transitive, or locked dependencies changed",
    );
  });

  test("missing current inputs invalidates conservatively", () => {
    const state = baseState();
    const current = snapshot(["src/a.ts"], new Map([["src/a.ts", firstHash]]), new Map());
    const reconciled = reconcileAuditFiles(state, current);

    expect(reconciled[0]?.status).toBe("pending");
    expect(reconciled[0]?.invalidationReasons).toContain(
      "Current audit inputs are unavailable; conservative invalidation required",
    );
    expect(inspectAuditState(state, current).pending).toEqual(["src/a.ts"]);
  });

  test("invalidated files reopen related completed tasks but preserve unrelated tasks", () => {
    const state = baseState();
    state.tasks = [
      {
        id: "Q-related",
        priority: "P1",
        status: "done",
        evidence: ["review"],
        paths: ["src/a.ts"],
      },
      {
        id: "Q-unrelated",
        priority: "P2",
        status: "done",
        evidence: ["review"],
        paths: ["docs/other.md"],
      },
    ];
    const current = snapshot(["src/a.ts"], new Map([["src/a.ts", secondHash]]));
    const files = reconcileAuditFiles(state, current);
    const tasks = reconcileAuditTasks(state, files);

    expect(tasks.find((task) => task.id === "Q-related")).toMatchObject({
      status: "pending",
      reopenReasons: ["Input-bound review invalidated 1 related file"],
    });
    expect(tasks.find((task) => task.id === "Q-unrelated")?.status).toBe("done");
    expect(inspectAuditState(state, current).errors).toContain(
      "Completed task Q-related depends on pending files: src/a.ts",
    );
  });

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
      reviewedBy: "independent test review",
      inputs: inputs(),
      issues: [],
    });
    const current = snapshot(["src/a.ts"], new Map([["src/a.ts", secondHash]]));
    expect(reconcileAuditFiles(state, current)).toHaveLength(2);
    const reconciled = reconcileAuditFiles(state, current, { preserveRemoved: false });
    expect(reconciled).toHaveLength(1);
    expect(reconciled[0]).toMatchObject({
      path: "src/a.ts",
      sha256: secondHash,
      status: "pending",
      issues: [],
    });
    expect(reconciled[0]?.invalidationReasons).toContain("Local file content changed");
  });

  test("renames are represented as one pending addition plus one removed or preserved entry", () => {
    const state = baseState();
    state.files.push({
      path: "src/old.ts",
      sha256: firstHash,
      status: "reviewed",
      reviewedAt: "2026-01-01",
      reviewedBy: "independent test review",
      inputs: inputs(),
      issues: [],
    });
    const current = snapshot(
      ["src/a.ts", "src/new.ts"],
      new Map([
        ["src/a.ts", firstHash],
        ["src/new.ts", secondHash],
      ]),
    );

    const preserved = reconcileAuditFiles(state, current);
    expect(preserved.map((entry) => [entry.path, entry.status])).toEqual([
      ["src/a.ts", "reviewed"],
      ["src/new.ts", "pending"],
      ["src/old.ts", "reviewed"],
    ]);

    const removed = reconcileAuditFiles(state, current, { preserveRemoved: false });
    expect(removed.map((entry) => [entry.path, entry.status])).toEqual([
      ["src/a.ts", "reviewed"],
      ["src/new.ts", "pending"],
    ]);
  });

  test("review accepts exact files only", () => {
    const state = baseState();
    const current = snapshot(["src/a.ts"], new Map([["src/a.ts", firstHash]]));
    const result = reviewExactFiles(
      state,
      current,
      ["src/a.ts"],
      "2026-01-02",
      "independent test review",
    );
    expect(result.errors).toEqual([]);
    expect(result.files[0]).toMatchObject({
      status: "reviewed",
      reviewedBy: "independent test review",
      inputs: inputs(),
    });
    const rejected = reviewExactFiles(
      state,
      current,
      ["src"],
      "2026-01-02",
      "independent test review",
    );
    expect(rejected.errors).toContain("No audited file exactly matches: src");
    const wildcard = reviewExactFiles(
      state,
      current,
      ["src/*"],
      "2026-01-02",
      "independent test review",
    );
    expect(wildcard.errors).toContain("No audited file exactly matches: src/*");
    const empty = reviewExactFiles(state, current, [], "2026-01-02", "independent test review");
    expect(empty.errors).toContain("At least one exact audited file is required");
  });

  test("rejects missing reviewer provenance and a mismatched snapshot", () => {
    const state = baseState();
    const current = snapshot(["src/a.ts"], new Map([["src/a.ts", firstHash]]));

    expect(reviewExactFiles(state, current, ["src/a.ts"], "2026-01-02", "").errors).toContain(
      "reviewedBy must be non-empty",
    );
    expect(
      reviewExactFiles(
        state,
        current,
        ["src/a.ts"],
        "2026-01-02",
        "bun run --cwd tooling/quality audit-state.ts --review",
      ).errors,
    ).toContain("reviewedBy must identify a reviewer/source, not a review command");
    expect(
      reviewExactFiles(
        state,
        { ...current, upstreamCommit: "b".repeat(40) },
        ["src/a.ts"],
        "2026-01-02",
        "independent test review",
      ).errors,
    ).toContain("Cannot review files against a different upstream snapshot");
  });
});

describe("audit state migration", () => {
  test("preserves legacy evidence but requires input-bound re-review", () => {
    const legacy = {
      schemaVersion: 1,
      rulesVersion: 2,
      upstreamCommit,
      tasks: [],
      files: [
        {
          path: "src/a.ts",
          sha256: firstHash,
          status: "reviewed",
          reviewedAt: "2026-01-01",
          reviewedBy: "bun run audit-state.ts --review",
          issues: ["existing finding"],
        },
      ],
    };

    const migrated = migrateAuditState(legacy);

    expect(migrated.errors).toEqual([]);
    expect(migrated.state?.schemaVersion).toBe(AUDIT_SCHEMA_VERSION);
    expect(migrated.state?.rulesVersion).toBe(AUDIT_RULES_VERSION);
    expect(migrated.state?.files[0]).toMatchObject({
      path: "src/a.ts",
      status: "pending",
      issues: ["existing finding"],
      legacyReview: {
        schemaVersion: 1,
        status: "reviewed",
        reviewedAt: "2026-01-01",
        reviewedBy: "bun run audit-state.ts --review",
      },
    });
    expect(migrated.state?.files[0]?.invalidationReasons).toContain(
      "Schema v1 reviewed record has only a review command string, not review provenance",
    );
  });

  test("distinguishes missing reviewer, generic metadata, and pending legacy records", () => {
    const legacy = {
      schemaVersion: 1,
      rulesVersion: 2,
      upstreamCommit,
      tasks: [],
      files: [
        {
          path: "src/missing.ts",
          sha256: firstHash,
          status: "reviewed",
          reviewedAt: "2026-01-01",
          issues: [],
        },
        {
          path: "src/unbound.ts",
          sha256: firstHash,
          status: "reviewed",
          reviewedAt: "2026-01-01",
          reviewedBy: "someone",
          issues: [],
        },
        {
          path: "src/pending.ts",
          sha256: firstHash,
          status: "pending",
          issues: [],
        },
      ],
    };

    const migrated = migrateAuditState(legacy);
    const reasons = migrated.state?.files.map((file) => file.invalidationReasons?.[0]);

    expect(reasons).toEqual([
      "Schema v1 reviewed record has no reviewer provenance or input-bound evidence",
      "Schema v1 reviewed record has metadata but no input-bound evidence",
      "Schema v1 pending review remains pending during migration (record 2)",
    ]);
  });
});

test("review signing rejects files or inputs changed after they were read", () => {
  const reviewed = snapshot(["src/a.ts"], new Map([["src/a.ts", firstHash]]));

  expect(verifyCurrentReviewInputs(reviewed, reviewed, ["src/a.ts"])).toEqual([]);
  expect(
    verifyCurrentReviewInputs(
      reviewed,
      snapshot(["src/a.ts"], new Map([["src/a.ts", secondHash]])),
      ["src/a.ts"],
    ),
  ).toContain("Review inputs changed before signing: src/a.ts");
  expect(
    verifyCurrentReviewInputs(
      reviewed,
      snapshot(
        ["src/a.ts"],
        new Map([["src/a.ts", firstHash]]),
        new Map([["src/a.ts", inputs({ dependencies: "f".repeat(64) })]]),
      ),
      ["src/a.ts"],
    ),
  ).toContain("Review inputs changed before signing: src/a.ts");
});
