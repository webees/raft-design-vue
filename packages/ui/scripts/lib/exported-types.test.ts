import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { collectExportedTypes, collectModuleExports } from "./exported-types.mjs";

describe("collectExportedTypes", () => {
  it("resolves declarations re-exported through export * and named aliases", () => {
    const directory = mkdtempSync(join(tmpdir(), "raft-exported-types-"));
    try {
      writeFileSync(
        join(directory, "parts.ts"),
        [
          "export interface DirectProps { value: string }",
          "export type Renamed = string",
          "export function Runtime() {}",
        ].join("\n"),
      );
      writeFileSync(
        join(directory, "index.ts"),
        [
          'export * from "./parts"',
          'export type { Renamed as PublicAlias } from "./parts"',
          'export { default as Thing } from "./Thing.vue"',
          "export const value = 1",
        ].join("\n"),
      );

      const indexPath = join(directory, "index.ts");
      expect(collectExportedTypes([indexPath])).toEqual(["DirectProps", "PublicAlias", "Renamed"]);
      expect(collectModuleExports([indexPath]).get(indexPath)).toEqual({
        types: ["DirectProps", "PublicAlias", "Renamed"],
        values: ["Runtime", "Thing", "value"],
      });
    } finally {
      rmSync(directory, { force: true, recursive: true });
    }
  });

  it("fails closed when an input file cannot be read", () => {
    expect(() => collectExportedTypes([join(tmpdir(), "raft-missing-barrel.ts")])).toThrow(
      "Unable to read source file",
    );
  });

  it("fails closed when an input file has a syntax error", () => {
    const directory = mkdtempSync(join(tmpdir(), "raft-exported-types-"));
    const file = join(directory, "broken.ts");
    try {
      writeFileSync(file, "export type {");
      expect(() => collectExportedTypes([file])).toThrow("Unable to parse");
    } finally {
      rmSync(directory, { force: true, recursive: true });
    }
  });
});
