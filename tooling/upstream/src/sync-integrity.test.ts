import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "bun:test";

import { sha256 } from "./shared";
import {
  inspectSyncedFiles,
  pruneStaleSyncedFiles,
  SNAPSHOT_MARKER,
  snapshotReady,
} from "./sync-integrity";

const roots: string[] = [];

async function fixture(files: Record<string, string>): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), "raft-sync-integrity-"));
  roots.push(root);
  for (const [path, content] of Object.entries(files)) {
    await mkdir(join(root, path, ".."), { recursive: true });
    await writeFile(join(root, path), content);
  }
  return root;
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { force: true, recursive: true })));
});

describe("upstream sync integrity", () => {
  it("accepts matching files and rejects missing, modified or stale files", async () => {
    const root = await fixture({
      "design/guide.md": "guide",
      "tooling/upstream/UPSTREAM-LICENSE": "MIT",
    });
    const files = {
      "design/guide.md": sha256("guide"),
      "tooling/upstream/UPSTREAM-LICENSE": sha256("MIT"),
    };
    expect(inspectSyncedFiles(root, files)).toEqual([]);

    await writeFile(join(root, "design/guide.md"), "changed");
    await writeFile(join(root, "design/stale.md"), "old");
    await rm(join(root, "tooling/upstream/UPSTREAM-LICENSE"));
    expect(inspectSyncedFiles(root, files)).toEqual([
      "design/guide.md: SHA-256 does not match upstream.lock.json",
      "design/stale.md: stale synced file",
      "tooling/upstream/UPSTREAM-LICENSE: missing synced file",
    ]);
  });

  it("rejects unsafe lock paths", async () => {
    const root = await fixture({});
    expect(inspectSyncedFiles(root, { "../escape": sha256("x") })).toEqual([
      "../escape: unsafe lock path",
    ]);
  });

  it("removes unchanged stale files and refuses to delete local edits", async () => {
    const root = await fixture({
      "design/old/file.md": "old",
      "design/edited.md": "edited",
    });
    expect(() =>
      pruneStaleSyncedFiles(
        root,
        {
          "design/old/file.md": sha256("old"),
          "design/edited.md": sha256("original"),
          "design/missing.md": sha256("missing"),
        },
        {},
      ),
    ).toThrow("Refusing to remove locally modified synced file: design/edited.md");
  });

  it("removes stale files and their empty directories without touching retained files", async () => {
    const root = await fixture({
      "design/old/file.md": "old",
      "design/current.md": "current",
    });
    const removed = pruneStaleSyncedFiles(
      root,
      {
        "design/old/file.md": sha256("old"),
        "design/current.md": sha256("current"),
        "design/already-gone.md": sha256("gone"),
      },
      { "design/current.md": sha256("current") },
    );
    expect(removed).toEqual(["design/old/file.md"]);
    expect(await readFile(join(root, "design/current.md"), "utf8")).toBe("current");
    await expect(readFile(join(root, "design/old/file.md"))).rejects.toThrow();
  });

  it("requires the completion marker to name the requested commit", async () => {
    const root = await fixture({
      [`snapshot/${SNAPSHOT_MARKER}`]: `${"a".repeat(40)}\n`,
    });
    expect(snapshotReady(join(root, "snapshot"), "a".repeat(40))).toBe(true);
    expect(snapshotReady(join(root, "snapshot"), "b".repeat(40))).toBe(false);
    expect(snapshotReady(join(root, "missing"), "a".repeat(40))).toBe(false);
  });
});
