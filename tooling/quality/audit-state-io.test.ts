import { expect, test } from "bun:test";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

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
