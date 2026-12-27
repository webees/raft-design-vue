/**
 * Fails when the locked upstream root or `/wip` entries export a value or type
 * that the corresponding local entry does not.
 *
 * The probe imports through the real entry modules so aliases, re-exports and
 * `export *` chains are evaluated by TypeScript instead of a regex. Component
 * barrel types remain covered as an additional regression net.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { collectExportedTypes, collectModuleExports } from "./lib/exported-types.mjs";

export function runApiSurfaceCheck(options = {}) {
  const uiRoot = options.uiRoot ?? join(import.meta.dirname, "..");
  const root = options.root ?? join(uiRoot, "../..");
  const compilerScript =
    options.compilerScript ?? join(uiRoot, "node_modules/vue-tsc/bin/vue-tsc.js");
  const manifest =
    options.manifest ??
    JSON.parse(readFileSync(join(root, "tooling/upstream/component-manifest.json"), "utf8"));
  let upstreamSource = options.upstreamSource;
  if (!upstreamSource) {
    const lock = JSON.parse(
      readFileSync(join(root, "tooling/upstream/upstream.lock.json"), "utf8"),
    );
    upstreamSource = join(
      root,
      "tooling/upstream/.work",
      `raft-design-${lock.commit}`,
      "packages/ui/src",
    );
  }
  const requireBarrels = options.requireBarrels ?? true;
  const upstream = join(upstreamSource, "components");

  if (!existsSync(upstream) && requireBarrels) {
    return {
      ok: false,
      reason: `Upstream snapshot missing: ${upstreamSource}\nRun \`bun run sync:upstream\`.`,
    };
  }

  const barrels = [];
  for (const entry of existsSync(upstream) ? readdirSync(upstream) : []) {
    const dir = join(upstream, entry);
    if (!statSync(dir).isDirectory()) continue;
    if (manifest.components[entry]?.status !== "ported") continue;
    const barrel = join(dir, "index.ts");
    if (existsSync(barrel)) barrels.push(barrel);
  }

  if (requireBarrels && barrels.length === 0) {
    return { ok: false, reason: "No ported upstream component barrels were found." };
  }

  const upstreamRoot = join(upstreamSource, "index-exports.ts");
  const upstreamWip = join(upstreamSource, "wip-exports.ts");
  const localRoot = join(uiRoot, "src/index.ts");
  const localWip = join(uiRoot, "src/wip.ts");
  if (![upstreamRoot, upstreamWip, localRoot, localWip].every(existsSync)) {
    return {
      ok: false,
      reason: "Unable to inspect the locked upstream or local root /wip entries.",
    };
  }
  const moduleExports = collectModuleExports([upstreamRoot, upstreamWip, localRoot, localWip]);
  const upstreamRootExports = moduleExports.get(upstreamRoot);
  const upstreamWipExports = moduleExports.get(upstreamWip);
  if (!upstreamRootExports || !upstreamWipExports) {
    return {
      ok: false,
      reason: "Unable to inspect the locked upstream root or /wip export lists.",
    };
  }

  const barrelTypes = collectExportedTypes(barrels);
  const rootTypes = [...new Set([...upstreamRootExports.types, ...barrelTypes])];
  const rootValues = upstreamRootExports.values;
  const wipTypes = upstreamWipExports.types;
  const wipValues = upstreamWipExports.values;

  const importLines = [];
  const addImports = (prefix, values, types, source) => {
    values.forEach((name, index) => {
      importLines.push(`import { ${name} as ${prefix}Value${index} } from "${source}";`);
      importLines.push(`void ${prefix}Value${index};`);
    });
    types.forEach((name, index) => {
      importLines.push(`import type { ${name} as ${prefix}Type${index} } from "${source}";`);
    });
  };

  addImports("Root", rootValues, rootTypes, "./index");
  addImports("Wip", wipValues, wipTypes, "./wip");

  const probeName = options.probeName ?? "__api-surface.probe.ts";
  const probe = join(uiRoot, "src", probeName);
  writeFileSync(probe, `${importLines.join("\n")}\n`);

  let output = "";
  let compilerFailed = false;
  try {
    execFileSync(process.execPath, [compilerScript, "--noEmit", "-p", "tsconfig.json"], {
      cwd: uiRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch (error) {
    compilerFailed = true;
    output = `${error.stdout ?? ""}${error.stderr ?? ""}`;
  } finally {
    rmSync(probe, { force: true });
  }

  const diagnostics = output.split("\n").filter((line) => /\berror TS\d+\b/.test(line));
  const unrelated = diagnostics.filter((line) => !line.includes(probeName));
  const missing = [
    ...new Set(
      diagnostics
        .filter((line) => line.includes(probeName))
        .map((line) => line.match(/no exported member (?:named )?'(\w+)'/)?.[1])
        .filter(Boolean),
    ),
  ].sort();

  if (missing.length || compilerFailed || unrelated.length) {
    return { ok: false, missing, unrelated, output: output.trim() };
  }

  return {
    ok: true,
    counts: {
      rootValues: rootValues.length,
      rootTypes: rootTypes.length,
      wipValues: wipValues.length,
      wipTypes: wipTypes.length,
    },
  };
}

if (import.meta.main) {
  const result = runApiSurfaceCheck();
  if (!result.ok) {
    if (result.reason) {
      console.error(result.reason);
    } else if (result.missing?.length) {
      console.error(
        `Missing ${result.missing.length} upstream export(s):\n- ${result.missing.join("\n- ")}`,
      );
      if (result.unrelated?.length) {
        console.error(`Unrelated type diagnostics:\n${result.unrelated.join("\n")}`);
      }
    } else {
      console.error(`vue-tsc failed while checking the API surface:\n${result.output}`);
    }
    process.exit(1);
  }
  const { counts } = result;
  console.log(
    [
      "API surface:",
      `root ${counts.rootValues}/${counts.rootValues} values,`,
      `${counts.rootTypes}/${counts.rootTypes} types;`,
      `/wip ${counts.wipValues}/${counts.wipValues} values,`,
      `${counts.wipTypes}/${counts.wipTypes} types.`,
    ].join(" "),
  );
}
