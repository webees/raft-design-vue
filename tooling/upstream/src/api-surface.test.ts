import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { afterEach, describe, expect, test } from "bun:test";

import { runApiSurfaceCheck } from "../../../packages/ui/scripts/check-api-surface.mjs";

const compilerScript = resolve(
  import.meta.dirname,
  "../../../packages/ui/node_modules/vue-tsc/bin/vue-tsc.js",
);
const fixtures: string[] = [];

function fixture(options: {
  upstreamRoot: string;
  upstreamWip: string;
  localRoot: string;
  localWip: string;
}) {
  const root = mkdtempSync(join(tmpdir(), "raft-api-surface-"));
  fixtures.push(root);
  const uiRoot = join(root, "packages/ui");
  const upstreamSource = join(root, "upstream");
  mkdirSync(join(uiRoot, "src"), { recursive: true });
  mkdirSync(upstreamSource, { recursive: true });
  writeFileSync(
    join(uiRoot, "tsconfig.json"),
    JSON.stringify({
      compilerOptions: {
        target: "ESNext",
        module: "ESNext",
        moduleResolution: "Bundler",
        strict: true,
        noEmit: true,
        skipLibCheck: true,
      },
      include: ["src/**/*.ts"],
    }),
  );
  writeFileSync(join(uiRoot, "src/index.ts"), options.localRoot);
  writeFileSync(join(uiRoot, "src/wip.ts"), options.localWip);
  writeFileSync(join(upstreamSource, "index-exports.ts"), options.upstreamRoot);
  writeFileSync(join(upstreamSource, "wip-exports.ts"), options.upstreamWip);
  return runApiSurfaceCheck({
    uiRoot,
    upstreamSource,
    manifest: { components: {} },
    requireBarrels: false,
    compilerScript,
  });
}

afterEach(() => {
  for (const root of fixtures.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("API surface checker", () => {
  const valid = {
    upstreamRoot: 'export const RootValue = 1;\nexport type RootProps = { size: "sm" };\n',
    upstreamWip: 'export const WipValue = 1;\nexport type WipProps = { size: "sm" };\n',
  };

  test("passes for matching root and /wip values and types", () => {
    expect(
      fixture({
        ...valid,
        localRoot: valid.upstreamRoot,
        localWip: valid.upstreamWip,
      }),
    ).toMatchObject({ ok: true });
  });

  test("fails when a local export is deleted", () => {
    expect(
      fixture({
        ...valid,
        localRoot: 'export type RootProps = { size: "sm" };\n',
        localWip: valid.upstreamWip,
      }),
    ).toMatchObject({ ok: false, missing: ["RootValue"] });
  });

  test("fails when an export is placed only in the wrong entry", () => {
    expect(
      fixture({
        upstreamRoot: `${valid.upstreamRoot}export const RootOnly = 1;\n`,
        upstreamWip: valid.upstreamWip,
        localRoot: valid.upstreamRoot,
        localWip: `${valid.upstreamWip}export const RootOnly = 1;\n`,
      }),
    ).toMatchObject({ ok: false, missing: ["RootOnly"] });
  });

  test("fails when an exported value becomes type-only", () => {
    const result = fixture({
      ...valid,
      localRoot: 'export type RootValue = number;\nexport type RootProps = { size: "sm" };\n',
      localWip: valid.upstreamWip,
    });
    expect(result).toMatchObject({ ok: false });
    expect(result.ok ? "" : result.output).toContain("only refers to a type");
  });

  test("fails closed when the upstream export lists are missing", () => {
    const root = mkdtempSync(join(tmpdir(), "raft-api-surface-missing-"));
    fixtures.push(root);
    const uiRoot = join(root, "packages/ui");
    mkdirSync(join(uiRoot, "src"), { recursive: true });
    writeFileSync(join(uiRoot, "src/index.ts"), "");
    writeFileSync(join(uiRoot, "src/wip.ts"), "");
    expect(
      runApiSurfaceCheck({
        uiRoot,
        upstreamSource: join(root, "missing"),
        manifest: { components: {} },
        requireBarrels: false,
        compilerScript,
      }),
    ).toMatchObject({ ok: false });
  });
});
