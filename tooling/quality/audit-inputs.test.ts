import { expect, test } from "bun:test";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { buildAuditInputs, type AuditComponentSource } from "./audit-inputs";

const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");

const fixture = (
  files: Record<string, string>,
): {
  root: string;
  hashes: Map<string, string>;
  cleanup: () => void;
} => {
  const root = mkdtempSync(join(tmpdir(), "raft-audit-inputs-"));
  const hashes = new Map<string, string>();
  for (const [path, content] of Object.entries(files)) {
    const absolute = join(root, path);
    mkdirSync(dirname(absolute), { recursive: true });
    writeFileSync(absolute, content);
    hashes.set(path, sha256(content));
  }
  return { root, hashes, cleanup: () => rmSync(root, { recursive: true, force: true }) };
};

const components: Record<string, AuditComponentSource> = {
  button: {
    status: "ported",
    localPath: "packages/ui/src/components/button",
    upstreamPath: "packages/ui/src/components/button",
  },
  "filter-menu": {
    status: "ported",
    localPath: "packages/ui/src/components/filter-menu",
    upstreamPath: "packages/ui/src/components/filter-menu",
  },
};

const baseFiles = {
  "apps/docs/package.json": "{}",
  "bun.lock": "lock",
  "package.json": "{}",
  "packages/ui/package.json": "{}",
  "packages/ui/src/components/button/Button.vue":
    'import ButtonPart from "../../lib/button-part";\n<template><div /></template>',
  "packages/ui/src/components/filter-menu/FilterMenu.vue": "<template><div /></template>",
  "packages/ui/src/lib/button-part.ts":
    'import { leaf } from "./button-leaf";\nexport const button = leaf;',
  "packages/ui/src/lib/button-leaf.ts": "export const leaf = 1;",
  "tooling/quality/audit-state-lib.ts": "export const rules = 1;",
};

const upstream = (button = "1", filterMenu = "2", shared = "3") =>
  new Map([
    ["packages/ui/src/components/button/button.tsx", button],
    ["packages/ui/src/components/filter-menu/filter-menu.tsx", filterMenu],
    ["packages/ui/src/lib/shared.ts", shared],
    ["design/components/other.md", "constant"],
  ]);

test("upstream changes propagate only through the mapped component and shared inputs", () => {
  const work = fixture(baseFiles);
  try {
    const files = Object.keys(baseFiles);
    const initial = buildAuditInputs({
      root: work.root,
      upstreamFiles: upstream(),
      components,
      files,
      hashes: work.hashes,
      rulesVersion: 3,
    }).get("packages/ui/src/components/button/Button.vue");
    const unrelated = buildAuditInputs({
      root: work.root,
      upstreamFiles: upstream("1", "changed"),
      components,
      files,
      hashes: work.hashes,
      rulesVersion: 3,
    }).get("packages/ui/src/components/button/Button.vue");
    const related = buildAuditInputs({
      root: work.root,
      upstreamFiles: upstream("changed"),
      components,
      files,
      hashes: work.hashes,
      rulesVersion: 3,
    }).get("packages/ui/src/components/button/Button.vue");
    const shared = buildAuditInputs({
      root: work.root,
      upstreamFiles: upstream("1", "2", "changed"),
      components,
      files,
      hashes: work.hashes,
      rulesVersion: 3,
    }).get("packages/ui/src/components/button/Button.vue");

    expect(unrelated?.upstream).toBe(initial?.upstream);
    expect(related?.upstream).not.toBe(initial?.upstream);
    expect(shared?.upstream).not.toBe(initial?.upstream);
  } finally {
    work.cleanup();
  }
});

test("transitive dependency, rules, generator, and lockfile changes alter input fingerprints", () => {
  const work = fixture(baseFiles);
  try {
    const files = Object.keys(baseFiles);
    const button = "packages/ui/src/components/button/Button.vue";
    const build = (hashes = work.hashes, rulesVersion = 3) =>
      buildAuditInputs({
        root: work.root,
        upstreamFiles: upstream(),
        components,
        files,
        hashes,
        rulesVersion,
      }).get(button);
    const initial = build();

    const changedLeaf = new Map(work.hashes);
    changedLeaf.set("packages/ui/src/lib/button-leaf.ts", "f".repeat(64));
    expect(build(changedLeaf)?.dependencies).not.toBe(initial?.dependencies);

    expect(build(work.hashes, 4)?.rules).not.toBe(initial?.rules);

    const changedGenerator = new Map(work.hashes);
    changedGenerator.set("tooling/quality/audit-state-lib.ts", "e".repeat(64));
    expect(build(changedGenerator)?.generators).not.toBe(initial?.generators);

    const changedLock = new Map(work.hashes);
    changedLock.set("bun.lock", "d".repeat(64));
    expect(build(changedLock)?.dependencies).not.toBe(initial?.dependencies);
  } finally {
    work.cleanup();
  }
});

test("unresolved local imports conservatively bind the complete local dependency set", () => {
  const files = {
    ...baseFiles,
    "packages/ui/src/components/button/Button.vue": 'import "./missing";\n<div />',
    "packages/ui/src/lib/unrelated.ts": "export const unrelated = 1;",
  };
  const work = fixture(files);
  try {
    const auditFiles = Object.keys(files);
    const build = (hashes: Map<string, string>) =>
      buildAuditInputs({
        root: work.root,
        upstreamFiles: upstream(),
        components,
        files: auditFiles,
        hashes,
        rulesVersion: 3,
      }).get("packages/ui/src/components/button/Button.vue");
    const initial = build(work.hashes);
    const changedUnrelated = new Map(work.hashes);
    changedUnrelated.set("packages/ui/src/lib/unrelated.ts", "a".repeat(64));

    expect(build(changedUnrelated)?.dependencies).not.toBe(initial?.dependencies);
  } finally {
    work.cleanup();
  }
});

test("dependency cycles terminate and still propagate descendant changes", () => {
  const files = {
    ...baseFiles,
    "packages/ui/src/components/button/Button.vue":
      'import { left } from "../../lib/cycle-left";\n<div />',
    "packages/ui/src/lib/cycle-left.ts":
      'import { right } from "./cycle-right";\nexport const left = right;',
    "packages/ui/src/lib/cycle-right.ts":
      'import { left } from "./cycle-left";\nexport const right = left;',
  };
  const work = fixture(files);
  try {
    const auditFiles = Object.keys(files);
    const build = (hashes: Map<string, string>) =>
      buildAuditInputs({
        root: work.root,
        upstreamFiles: upstream(),
        components,
        files: auditFiles,
        hashes,
        rulesVersion: 3,
      }).get("packages/ui/src/components/button/Button.vue");
    const initial = build(work.hashes);
    const changed = new Map(work.hashes);
    changed.set("packages/ui/src/lib/cycle-right.ts", "b".repeat(64));

    expect(build(changed)?.dependencies).not.toBe(initial?.dependencies);
  } finally {
    work.cleanup();
  }
});

test("content without a component mapping invalidates when any upstream file changes", () => {
  const files = {
    ...baseFiles,
    "apps/docs/example.md": "# Example",
  };
  const work = fixture(files);
  try {
    const auditFiles = Object.keys(files);
    const build = (upstreamFiles: Map<string, string>) =>
      buildAuditInputs({
        root: work.root,
        upstreamFiles,
        components,
        files: auditFiles,
        hashes: work.hashes,
        rulesVersion: 3,
      }).get("apps/docs/example.md");
    const initial = build(upstream());
    const changed = build(new Map([...upstream(), ["design/components/unmapped.md", "changed"]]));

    expect(changed?.upstream).not.toBe(initial?.upstream);
  } finally {
    work.cleanup();
  }
});

test("changing audit tests does not invalidate every production file as a generator", () => {
  const files = {
    ...baseFiles,
    "tooling/quality/audit-inputs.test.ts": "test('initial', () => {});",
  };
  const work = fixture(files);
  try {
    const auditFiles = Object.keys(files);
    const button = "packages/ui/src/components/button/Button.vue";
    const build = (hashes: Map<string, string>) =>
      buildAuditInputs({
        root: work.root,
        upstreamFiles: upstream(),
        components,
        files: auditFiles,
        hashes,
        rulesVersion: 3,
      }).get(button);
    const initial = build(work.hashes);
    const changed = new Map(work.hashes);
    changed.set("tooling/quality/audit-inputs.test.ts", "c".repeat(64));

    expect(build(changed)).toEqual(initial);
  } finally {
    work.cleanup();
  }
});
