import { expect, test } from "bun:test";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

const scriptPath = resolve(import.meta.dirname, "audit-state.ts");
const reviewPath = "packages/ui/src/components/sample/Sample.vue";
const untouchedPath = "packages/ui/src/components/untouched/Untouched.vue";
const unmappedPath = "apps/docs/example.md";
const dependencyPath = "packages/ui/src/lib/helper.ts";
const generatorPath = "tooling/quality/helper-generator.ts";
const commit = "a".repeat(40);
type FixtureState = {
  schemaVersion?: number;
  tasks?: { id: string; status: string }[];
  files: {
    path: string;
    status: string;
    legacyReview?: unknown;
    invalidationReasons?: string[];
    inputs?: { rules: string };
  }[];
};

const writeFixtureFile = (root: string, path: string, content: string) => {
  const absolute = join(root, path);
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, content);
};

const runCli = (root: string, ...args: string[]) =>
  spawnSync(process.execPath, [scriptPath, ...args], {
    cwd: root,
    encoding: "utf8",
    env: {
      ...process.env,
      RAFT_AUDIT_ROOT: root,
      RAFT_AUDIT_STATE: join(root, "tooling/quality/audit-state.json"),
    },
  });

test("real CLI preserves pending migrations and invalidates on upstream changes", () => {
  const root = mkdtempSync(join(tmpdir(), "raft-audit-state-cli-"));
  const upstreamPath = `tooling/upstream/.work/raft-design-${commit}/${reviewPath.replace(
    "Sample.vue",
    "Sample.tsx",
  )}`;
  const upstreamComponentPath = `tooling/upstream/.work/raft-design-${commit}/packages/ui/src/components/sample`;
  try {
    writeFixtureFile(root, "tooling/upstream/upstream.lock.json", JSON.stringify({ commit }));
    writeFixtureFile(
      root,
      "tooling/upstream/component-manifest.json",
      JSON.stringify({
        components: {
          sample: {
            status: "ported",
            localPath: "packages/ui/src/components/sample",
            upstreamPath: "packages/ui/src/components/sample",
          },
          untouched: {
            status: "ported",
            localPath: "packages/ui/src/components/untouched",
            upstreamPath: "packages/ui/src/components/untouched",
          },
        },
      }),
    );
    writeFixtureFile(
      root,
      reviewPath,
      '<script setup lang="ts">import { helper } from "../../lib/helper";</script>\n<template><div /></template>',
    );
    writeFixtureFile(root, untouchedPath, "<template><div /></template>");
    writeFixtureFile(root, unmappedPath, "# Example\n");
    writeFixtureFile(root, dependencyPath, "export const helper = 1;");
    writeFixtureFile(root, generatorPath, "export const generated = 1;");
    writeFixtureFile(
      root,
      "tooling/quality/audit-state.json",
      JSON.stringify({
        schemaVersion: 1,
        rulesVersion: 2,
        upstreamCommit: commit,
        tasks: [
          {
            id: "Q-fixture",
            priority: "P1",
            status: "done",
            evidence: ["legacy evidence"],
            paths: ["packages/ui/src/components/sample"],
          },
        ],
        files: [
          {
            path: reviewPath,
            sha256: "0".repeat(64),
            status: "reviewed",
            reviewedAt: "2026-01-01",
            reviewedBy: "bun run audit-state.ts --review",
            issues: [],
          },
        ],
      }),
    );
    writeFixtureFile(root, upstreamPath, "export const sample = 1;");
    writeFixtureFile(
      root,
      `tooling/upstream/.work/raft-design-${commit}/packages/ui/src/components/untouched/Untouched.tsx`,
      "export const untouched = 1;",
    );
    writeFixtureFile(
      root,
      `tooling/upstream/.work/raft-design-${commit}/design/example.md`,
      "# Upstream",
    );
    spawnSync("git", ["init", "-q"], { cwd: root, encoding: "utf8" });

    const firstUpdate = runCli(root, "--update");
    expect(firstUpdate.status).toBe(0);
    const emptyReview = runCli(root, "--reviewed-by", "isolated fixture direct review", "--review");
    expect(emptyReview.status).toBe(1);
    expect(emptyReview.stderr).toContain("At least one exact audited file is required");
    let state = JSON.parse(
      readFileSync(join(root, "tooling/quality/audit-state.json"), "utf8"),
    ) as FixtureState;
    expect(state.schemaVersion).toBe(2);
    expect(state.tasks?.find((task) => task.id === "Q-fixture")?.status).toBe("pending");
    const legacyFile = state.files.find((file) => file.path === reviewPath);
    expect(legacyFile?.status).toBe("pending");
    expect(legacyFile?.legacyReview).toBeDefined();
    expect(legacyFile?.invalidationReasons).toContain(
      "Schema v1 reviewed record has only a review command string, not review provenance",
    );

    const pendingCheck = runCli(root, "--check");
    expect(pendingCheck.status).toBe(1);
    expect(pendingCheck.stderr).toContain(reviewPath);
    const integrityCheck = runCli(root, "--check", "--integrity");
    expect(integrityCheck.status).toBe(0);
    expect(integrityCheck.stdout).toContain("integrity does not assert review completeness");
    const secondUpdate = runCli(root, "--update");
    expect(secondUpdate.status).toBe(0);

    const reviewed = runCli(
      root,
      "--reviewed-by",
      "isolated fixture direct review",
      "--review",
      reviewPath,
      untouchedPath,
      unmappedPath,
      dependencyPath,
      generatorPath,
    );
    expect(reviewed.status, reviewed.stderr).toBe(0);
    const currentCheck = runCli(root, "--check");
    expect(currentCheck.status, currentCheck.stderr).toBe(0);
    expect(runCli(root, "--update").status).toBe(0);
    expect(runCli(root, "--check").status).toBe(0);

    writeFixtureFile(root, dependencyPath, "export const helper = 2;");
    expect(runCli(root, "--update").status).toBe(0);
    state = JSON.parse(
      readFileSync(join(root, "tooling/quality/audit-state.json"), "utf8"),
    ) as FixtureState;
    expect(state.files.find((file) => file.path === dependencyPath)?.status).toBe("pending");
    expect(state.files.find((file) => file.path === untouchedPath)?.status).toBe("reviewed");
    expect(state.files.find((file) => file.path === reviewPath)?.invalidationReasons).toContain(
      "Direct, transitive, or locked dependencies changed",
    );

    const dependencyReview = runCli(
      root,
      "--reviewed-by",
      "isolated fixture direct review",
      "--review",
      reviewPath,
      dependencyPath,
    );
    expect(dependencyReview.status, dependencyReview.stderr).toBe(0);
    expect(runCli(root, "--check").status).toBe(0);

    writeFixtureFile(root, generatorPath, "export const generated = 2;");
    expect(runCli(root, "--update").status).toBe(0);
    state = JSON.parse(
      readFileSync(join(root, "tooling/quality/audit-state.json"), "utf8"),
    ) as FixtureState;
    for (const path of [reviewPath, untouchedPath, unmappedPath, dependencyPath, generatorPath]) {
      const file = state.files.find((candidate) => candidate.path === path);
      expect(file?.status).toBe("pending");
      expect(file?.invalidationReasons).toContain("Audit or source generators changed");
    }

    const generatorReview = runCli(
      root,
      "--reviewed-by",
      "isolated fixture direct review",
      "--review",
      reviewPath,
      untouchedPath,
      unmappedPath,
      dependencyPath,
      generatorPath,
    );
    expect(generatorReview.status, generatorReview.stderr).toBe(0);
    const stateWithRules = JSON.parse(
      readFileSync(join(root, "tooling/quality/audit-state.json"), "utf8"),
    ) as FixtureState;
    for (const file of stateWithRules.files) {
      if (file.inputs) file.inputs.rules = "f".repeat(64);
    }
    writeFixtureFile(root, "tooling/quality/audit-state.json", JSON.stringify(stateWithRules));
    expect(runCli(root, "--update").status).toBe(0);
    state = JSON.parse(
      readFileSync(join(root, "tooling/quality/audit-state.json"), "utf8"),
    ) as FixtureState;
    expect(state.files.every((file) => file.status === "pending")).toBe(true);
    expect(state.files.find((file) => file.path === reviewPath)?.invalidationReasons).toContain(
      "Audit rules version changed",
    );

    const ruleReview = runCli(
      root,
      "--reviewed-by",
      "isolated fixture direct review",
      "--review",
      reviewPath,
      untouchedPath,
      unmappedPath,
      dependencyPath,
      generatorPath,
    );
    expect(ruleReview.status, ruleReview.stderr).toBe(0);
    expect(runCli(root, "--check").status).toBe(0);

    writeFixtureFile(root, `${upstreamComponentPath}/Sample.tsx`, "export const sample = 2;");
    const upstreamUpdate = runCli(root, "--update");
    expect(upstreamUpdate.status).toBe(0);
    state = JSON.parse(
      readFileSync(join(root, "tooling/quality/audit-state.json"), "utf8"),
    ) as FixtureState;
    const changedUpstream = state.files.find((file) => file.path === reviewPath);
    expect(changedUpstream?.status).toBe("pending");
    expect(changedUpstream?.invalidationReasons).toContain("Relevant upstream inputs changed");
    expect(state.files.find((file) => file.path === untouchedPath)?.status).toBe("reviewed");
    expect(state.files.find((file) => file.path === unmappedPath)?.status).toBe("pending");

    expect(runCli(root, "--update").status).toBe(0);
    state = JSON.parse(
      readFileSync(join(root, "tooling/quality/audit-state.json"), "utf8"),
    ) as FixtureState;
    expect(state.files.find((file) => file.path === reviewPath)?.status).toBe("pending");
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
