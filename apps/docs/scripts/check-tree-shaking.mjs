import { mkdtemp, readFile, readdir, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { gzipSync } from "node:zlib";

import { createRsbuild } from "@rsbuild/core";

const root = resolve(import.meta.dirname, "../../..");
const entriesDir = join(root, "tests/tree-shaking/entries");
const names = ["text", "button", "wip", "filter-menu", "multi", "all", "styles"];
const work = await mkdtemp(join(tmpdir(), "raft-tree-shaking-"));
const packageRoot = join(root, "packages/ui");
const packageJson = await Bun.file(join(packageRoot, "package.json")).json();
const alias = {
  "@webees/raft-design-vue/styles.css": join(packageRoot, packageJson.exports["./styles.css"]),
  "@webees/raft-design-vue/wip": join(packageRoot, packageJson.exports["./wip"].import),
  "@webees/raft-design-vue": join(packageRoot, packageJson.exports["."].import),
};
const externals = [
  ...Object.keys(packageJson.dependencies ?? {}),
  ...Object.keys(packageJson.peerDependencies ?? {}),
];

const measure = async (dir) => {
  const files = await readdir(dir, { recursive: true });
  const assets = [];
  for (const file of files) {
    const path = join(dir, file);
    if (!(await stat(path)).isFile()) continue;
    const source = await readFile(path);
    assets.push({
      file,
      extension: extname(file),
      raw: source.byteLength,
      gzip: gzipSync(source, { level: 9 }).byteLength,
      source,
    });
  }
  return assets;
};

const results = new Map();
try {
  for (const name of names) {
    const distPath = join(work, name);
    const builder = await createRsbuild({
      cwd: root,
      rsbuildConfig: {
        source: { entry: { index: join(entriesDir, `${name}.ts`) } },
        resolve: { alias },
        output: {
          distPath: { root: distPath },
          filenameHash: false,
          minify: true,
          sourceMap: false,
          cleanDistPath: true,
        },
        logLevel: "error",
        performance: { chunkSplit: { strategy: "all-in-one" } },
        tools: { rspack: { externals } },
      },
    });
    await builder.build();
    results.set(name, await measure(distPath));
  }
} finally {
  await rm(work, { recursive: true, force: true });
}

for (const [name, assets] of results) {
  const js = assets.filter((asset) => asset.extension === ".js");
  const css = assets.filter((asset) => asset.extension === ".css");
  console.log(
    `${name.padEnd(12)} js ${js.reduce((sum, asset) => sum + asset.raw, 0)} B / ${js.reduce((sum, asset) => sum + asset.gzip, 0)} B gzip; css ${css.reduce((sum, asset) => sum + asset.raw, 0)} B / ${css.reduce((sum, asset) => sum + asset.gzip, 0)} B gzip`,
  );
}

const total = (name, extension) =>
  (results.get(name) ?? [])
    .filter((asset) => asset.extension === extension)
    .reduce((sum, asset) => sum + asset.gzip, 0);
const assertBudget = (condition, message) => {
  if (!condition) throw new Error(message);
};

const text = total("text", ".js");
const button = total("button", ".js");
const wip = total("wip", ".js");
const filterMenu = total("filter-menu", ".js");
const multi = total("multi", ".js");
const all = total("all", ".js");
const publishedCss = await readFile(join(packageRoot, "dist/styles.css"));
const css = gzipSync(publishedCss, { level: 9 }).byteLength;

assertBudget(all <= 420_000, `library ESM exceeds 420 kB gzip: ${all} B`);
assertBudget(css > 0 && css <= 80_000, `published CSS exceeds 80 kB gzip: ${css} B`);
assertBudget(text < 20_000, `TextSans retained unrelated component code: ${text} B`);
assertBudget(button < 20_000, `Button retained unrelated component code: ${button} B`);
assertBudget(
  Math.abs(button - wip) <= 1_000,
  `wip entry does not tree-shake like the root entry: ${wip} B vs ${button} B`,
);
assertBudget(filterMenu < 60_000, `FilterMenu bundle is unexpectedly large: ${filterMenu} B`);
assertBudget(multi <= button * 1.4, `adding TextSans duplicated the bundle: ${multi} B`);
assertBudget(
  all >= button * 20,
  `all-exports bundle is too small for the tree-shake assertion: ${all} B`,
);
assertBudget(
  all >= filterMenu * 5,
  `FilterMenu did not eliminate most of the library: ${filterMenu} B vs ${all} B`,
);

console.log(
  `Tree-shaking and budgets passed (minified consumers): TextSans ${(text / 1000).toFixed(1)} kB, Button ${(button / 1000).toFixed(1)} kB, FilterMenu ${(filterMenu / 1000).toFixed(1)} kB, all ${(all / 1000).toFixed(1)} / 420 kB gzip; published CSS ${(css / 1000).toFixed(1)} kB gzip (${(publishedCss.byteLength / 1000).toFixed(1)} kB raw) / 80 kB gzip.`,
);
