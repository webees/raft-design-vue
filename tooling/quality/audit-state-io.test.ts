import { expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

import { AUDIT_RULES_VERSION, AUDIT_SCHEMA_VERSION, type AuditState } from "./audit-state-lib";
import { writeAuditState } from "./audit-state-io";

const biomePath = resolve(import.meta.dirname, "../../node_modules/@biomejs/biome/bin/biome");

test("audit state writers leave Biome-formatted JSON", () => {
  const directory = mkdtempSync(join(import.meta.dirname, "audit-state-test-"));
  const statePath = join(directory, "audit-state.json");
  const state: AuditState = {
    schemaVersion: AUDIT_SCHEMA_VERSION,
    rulesVersion: AUDIT_RULES_VERSION,
    upstreamCommit: "a".repeat(40),
    tasks: [],
    files: [],
  };

  try {
    writeAuditState(statePath, state);
    expect(JSON.parse(readFileSync(statePath, "utf8"))).toEqual(state);
    expect(() =>
      execFileSync(process.execPath, [biomePath, "format", statePath], {
        stdio: "ignore",
      }),
    ).not.toThrow();
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
});

test("an interrupted atomic replacement preserves the existing destination", () => {
  const workspace = mkdtempSync(join(tmpdir(), "raft-audit-atomic-"));
  const destination = join(workspace, "existing");
  mkdirSync(destination);
  writeFileSync(join(destination, "sentinel.txt"), "keep");
  const state: AuditState = {
    schemaVersion: AUDIT_SCHEMA_VERSION,
    rulesVersion: AUDIT_RULES_VERSION,
    upstreamCommit: "a".repeat(40),
    tasks: [],
    files: [],
  };

  try {
    expect(() => writeAuditState(destination, state)).toThrow();
    expect(readFileSync(join(destination, "sentinel.txt"), "utf8")).toBe("keep");
    expect(existsSync(`${destination}.tmp-${process.pid}.json`)).toBe(false);
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
});
