import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { collectModuleExports } from "./lib/exported-types.mjs";

const uiRoot = resolve(import.meta.dirname, "..");
const root = resolve(uiRoot, "../..");
const vueVersions = ["3.5.0", "3.5.24", "3.5.45"];
const typeConsumerSource = join(root, "tests/type-consumer/index.ts");
const smokeSource = join(uiRoot, "tests/package-consumer-smoke.mjs");
const lock = JSON.parse(readFileSync(join(root, "tooling/upstream/upstream.lock.json"), "utf8"));
const upstreamSource = join(
  root,
  "tooling/upstream/.work",
  `raft-design-${lock.commit}`,
  "packages/ui/src",
);
const exportsByFile = collectModuleExports([
  join(upstreamSource, "index-exports.ts"),
  join(upstreamSource, "wip-exports.ts"),
]);
const upstreamRoot = exportsByFile.get(join(upstreamSource, "index-exports.ts"));
const upstreamWip = exportsByFile.get(join(upstreamSource, "wip-exports.ts"));

if (!upstreamRoot || !upstreamWip) {
  throw new Error("Unable to inspect the locked upstream export lists.");
}

const run = (args, options = {}) => {
  const result = spawnSync(process.execPath, args, {
    cwd: options.cwd,
    encoding: "utf8",
    env: process.env,
    maxBuffer: 32 * 1024 * 1024,
  });
  if (result.status !== 0) {
    process.stderr.write(result.stdout ?? "");
    process.stderr.write(result.stderr ?? "");
    throw new Error(`Failed (${result.status}): bun ${args.join(" ")}`);
  }
  return result.stdout ?? "";
};

const forbiddenDeclarationImports = [
  "reka-ui",
  "@vueuse/",
  "@floating-ui/",
  "@internationalized/",
  "@tanstack/",
  "aria-hidden",
  "defu",
  "ohash",
];
const declarationViolations = [];
const walk = (directory) => {
  for (const entry of readdirSync(directory)) {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) {
      walk(path);
    } else if (path.endsWith(".d.ts")) {
      const source = readFileSync(path, "utf8");
      for (const match of source.matchAll(/(?:from|import\()\s*["']([^"']+)["']/g)) {
        const specifier = match[1];
        if (
          forbiddenDeclarationImports.some(
            (forbidden) => specifier === forbidden || specifier.startsWith(forbidden),
          )
        ) {
          declarationViolations.push(`${path}: ${specifier}`);
        }
      }
    }
  }
};
walk(join(uiRoot, "dist"));
if (declarationViolations.length > 0) {
  throw new Error(
    `Public declarations import implementation dependencies:\n${declarationViolations.join("\n")}`,
  );
}

const work = mkdtempSync(join(tmpdir(), "raft-package-consumer-"));
const packDirectory = join(work, "pack");
const results = [];

try {
  mkdirSync(packDirectory);
  run(["pm", "pack", "--destination", packDirectory], { cwd: uiRoot });
  const tarballName = readdirSync(packDirectory).find((name) => name.endsWith(".tgz"));
  if (!tarballName) throw new Error("bun pm pack produced no tarball.");
  const tarball = join(packDirectory, tarballName);

  for (const version of vueVersions) {
    const consumer = join(work, `vue-${version}`);
    mkdirSync(consumer);
    copyFileSync(join(root, "bunfig.toml"), join(consumer, "bunfig.toml"));
    writeFileSync(
      join(consumer, "package.json"),
      `${JSON.stringify(
        {
          name: `raft-package-consumer-${version.replaceAll(".", "-")}`,
          private: true,
          type: "module",
        },
        null,
        2,
      )}\n`,
    );
    writeFileSync(
      join(consumer, "tsconfig.json"),
      `${JSON.stringify(
        {
          compilerOptions: {
            target: "ES2022",
            lib: ["ES2022", "DOM", "DOM.Iterable"],
            module: "ESNext",
            moduleResolution: "Bundler",
            strict: true,
            skipLibCheck: false,
            noEmit: true,
            jsx: "preserve",
          },
          include: ["index.ts"],
        },
        null,
        2,
      )}\n`,
    );
    copyFileSync(typeConsumerSource, join(consumer, "index.ts"));

    const packages = [
      tarball,
      `vue@${version}`,
      "typescript@5.9.3",
      ...(version === vueVersions.at(-1) ? ["jsdom@28.1.0"] : []),
    ];
    run(["add", ...packages, "--exact"], { cwd: consumer });
    run(["node_modules/typescript/bin/tsc", "-p", "tsconfig.json"], {
      cwd: consumer,
    });

    if (version === vueVersions.at(-1)) {
      writeFileSync(
        join(consumer, "expected-values.json"),
        `${JSON.stringify(
          {
            root: upstreamRoot.values,
            wip: upstreamWip.values,
          },
          null,
          2,
        )}\n`,
      );
      copyFileSync(smokeSource, join(consumer, "smoke.mjs"));
      results.push(run(["smoke.mjs"], { cwd: consumer }).trim());
    }
  }
} finally {
  rmSync(work, { force: true, recursive: true });
}

console.log(
  `Package consumer: tarball typechecks on Vue ${vueVersions.join(", ")}. ${results.join(" ")}`,
);
