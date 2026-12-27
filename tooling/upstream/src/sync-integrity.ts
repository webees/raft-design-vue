import { existsSync, readFileSync, readdirSync, rmdirSync, unlinkSync } from "node:fs";
import { dirname, isAbsolute, join, relative, sep } from "node:path";

import { sha256 } from "./shared";

export const SNAPSHOT_MARKER = ".raft-sync-complete";
export const SYNC_IN_PROGRESS = ".sync-in-progress";

const syncedFiles = [
  "packages/ui/scripts/vendor-build-tokens.mjs",
  "packages/ui/src/fonts.css",
  "packages/ui/src/themes.json",
  "packages/ui/src/tokens.json",
  "packages/ui/src/upstream-styles.css",
  "tooling/upstream/UPSTREAM-LICENSE",
  "tooling/upstream/UPSTREAM-NOTICE.md",
];

export type SyncedFileMap = Record<string, string>;

function normalized(root: string, path: string): string {
  return relative(root, path).split(sep).join("/");
}

function filesUnder(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith(".")) return [];
    const path = join(dir, entry.name);
    return entry.isDirectory() ? filesUnder(path) : entry.isFile() ? [path] : [];
  });
}

function safeRelative(path: string): boolean {
  return path.length > 0 && !isAbsolute(path) && !path.split("/").includes("..");
}

export function inspectSyncedFiles(root: string, files: SyncedFileMap): string[] {
  const findings: string[] = [];
  for (const [path, expected] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    if (!safeRelative(path)) {
      findings.push(`${path}: unsafe lock path`);
      continue;
    }
    const absolute = join(root, path);
    if (!existsSync(absolute)) {
      findings.push(`${path}: missing synced file`);
      continue;
    }
    const actual = sha256(readFileSync(absolute));
    if (actual !== expected) findings.push(`${path}: SHA-256 does not match upstream.lock.json`);
  }
  for (const absolute of filesUnder(join(root, "design"))) {
    const path = normalized(root, absolute);
    if (!(path in files)) findings.push(`${path}: stale synced file`);
  }
  for (const path of syncedFiles) {
    if (existsSync(join(root, path)) && !(path in files)) {
      findings.push(`${path}: stale synced file`);
    }
  }
  return findings.sort((a, b) => a.localeCompare(b));
}

export function pruneStaleSyncedFiles(
  root: string,
  previous: SyncedFileMap,
  next: SyncedFileMap,
): string[] {
  const removed: string[] = [];
  for (const [path, expected] of Object.entries(previous).sort(([a], [b]) => a.localeCompare(b))) {
    if (path in next) continue;
    if (!safeRelative(path)) throw new Error(`Unsafe upstream lock path: ${path}`);
    const absolute = join(root, path);
    if (!existsSync(absolute)) continue;
    if (sha256(readFileSync(absolute)) !== expected) {
      throw new Error(`Refusing to remove locally modified synced file: ${path}`);
    }
    unlinkSync(absolute);
    let parent = dirname(absolute);
    while (parent !== root && existsSync(parent) && readdirSync(parent).length === 0) {
      rmdirSync(parent);
      parent = dirname(parent);
    }
    removed.push(path);
  }
  return removed;
}

export function snapshotReady(dir: string, commit: string): boolean {
  const marker = join(dir, SNAPSHOT_MARKER);
  return existsSync(marker) && readFileSync(marker, "utf8").trim() === commit;
}
