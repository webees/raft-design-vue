import { execFileSync } from "node:child_process";
import { renameSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

import type { AuditState } from "./audit-state-lib";

const root = resolve(import.meta.dirname, "../..");
const biomePath = resolve(root, "node_modules/@biomejs/biome/bin/biome");

export function writeAuditState(statePath: string, state: AuditState) {
  const temporaryPath = `${statePath}.tmp-${process.pid}.json`;
  try {
    writeFileSync(temporaryPath, `${JSON.stringify(state, null, 2)}\n`);
    execFileSync(process.execPath, [biomePath, "format", "--write", temporaryPath], {
      stdio: "ignore",
    });
    renameSync(temporaryPath, statePath);
  } finally {
    rmSync(temporaryPath, { force: true });
  }
}
