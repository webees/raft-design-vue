/**
 * Fails when an upstream component barrel exports a type we do not.
 *
 * The check writes a temporary probe that imports every upstream type from the
 * package root and lets `vue-tsc` resolve it, so aliases, re-exports and
 * `export *` chains are all evaluated by the real compiler instead of a regex.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { collectExportedTypes } from "./lib/exported-types.mjs";

const uiRoot = join(import.meta.dirname, "..");
const root = join(uiRoot, "../..");
const lock = JSON.parse(readFileSync(join(root, "tooling/upstream/upstream.lock.json"), "utf8"));
const manifest = JSON.parse(
  readFileSync(join(root, "tooling/upstream/component-manifest.json"), "utf8"),
);
const upstream = join(
  root,
  "tooling/upstream/.work",
  `raft-design-${lock.commit}`,
  "packages/ui/src/components",
);

if (!existsSync(upstream)) {
  console.error(`Upstream snapshot missing: ${upstream}\nRun \`bun run sync:upstream\`.`);
  process.exit(1);
}

const barrels = [];
for (const entry of readdirSync(upstream)) {
  const dir = join(upstream, entry);
  if (!statSync(dir).isDirectory()) continue;
  if (manifest.components[entry]?.status !== "ported") continue;
  const barrel = join(dir, "index.ts");
  if (existsSync(barrel)) barrels.push(barrel);
}

if (barrels.length === 0) {
  console.error("No ported upstream component barrels were found.");
  process.exit(1);
}

const unique = collectExportedTypes(barrels);
const probe = join(uiRoot, "src/__api-surface.probe.ts");
writeFileSync(
  probe,
  `import type {\n${unique.map((name) => `  ${name},`).join("\n")}\n} from "./index";\n`,
);

let output = "";
let compilerFailed = false;
try {
  execFileSync(
    process.execPath,
    ["node_modules/vue-tsc/bin/vue-tsc.js", "--noEmit", "-p", "tsconfig.json"],
    {
      cwd: uiRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
} catch (error) {
  compilerFailed = true;
  output = `${error.stdout ?? ""}${error.stderr ?? ""}`;
} finally {
  rmSync(probe, { force: true });
}

const diagnostics = output.split("\n").filter((line) => /\berror TS\d+\b/.test(line));
const unrelated = diagnostics.filter((line) => !line.includes("__api-surface.probe.ts"));
const missing = [
  ...new Set(
    diagnostics
      .filter((line) => line.includes("__api-surface.probe.ts"))
      .map((line) => line.match(/no exported member (?:named )?'(\w+)'/)?.[1])
      .filter(Boolean),
  ),
].sort();

if (missing.length) {
  console.error(`Missing ${missing.length} upstream type(s):\n- ${missing.join("\n- ")}`);
  if (unrelated.length) console.error(`Unrelated type diagnostics:\n${unrelated.join("\n")}`);
  process.exit(1);
}

if (compilerFailed || unrelated.length) {
  console.error(`vue-tsc failed while checking the API surface:\n${output.trim()}`);
  process.exit(1);
}

console.log(`API surface: ${unique.length}/${unique.length} upstream types exported.`);
