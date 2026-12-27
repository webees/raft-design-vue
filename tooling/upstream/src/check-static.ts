import { readdir, readFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, relative } from "node:path";

import { LOCK_PATH, ROOT, TOOLING_DIR, readJson, type UpstreamLock } from "./shared";
import { inspectSyncedFiles, SYNC_IN_PROGRESS } from "./sync-integrity";
import { noticeCommit } from "./upstream-notice";

const root = join(import.meta.dir, "../../..");
const roots = ["packages/ui/src", "apps/docs/src", "tooling/upstream/src"];
const scriptRoots = [
  "packages/ui/scripts",
  "apps/docs/scripts",
  "tooling/upstream/src",
  "tooling/quality",
];
const commandFiles = ["packages/ui/src/tokens.json", "packages/ui/src/foundation.css"];
const ignored = /(?:\.d\.ts|\.generated\.ts|auto-imports\.d\.ts|\.css|\.json)$/;
const source = /\.(?:ts|tsx|vue|mjs|js)$/;
const nonBunCommand =
  /\b(?:node|npm|npx|pnpm|yarn|vp)\s+(?:run|install|i|ci|publish|scripts\/|node_modules\/)/;

const rules: Array<{ pattern: RegExp; message: string; componentsOnly?: boolean }> = [
  { pattern: /\bas\s+(?:any|never)\b/, message: "forbidden cast" },
  { pattern: /@ts-(?:ignore|expect-error)\b/, message: "forbidden TypeScript suppression" },
  { pattern: /\b(?:TODO|FIXME)\b/, message: "unfinished marker" },
  { pattern: /\bv-html\b/, message: "raw HTML injection", componentsOnly: true },
  {
    pattern: /\bJSON\.parse\b/,
    message: "ad-hoc JSON parsing in a component",
    componentsOnly: true,
  },
  {
    pattern: /\blocalStorage\b/,
    message: "direct storage access in a component",
    componentsOnly: true,
  },
  { pattern: /\bMath\.random\b/, message: "non-deterministic render value", componentsOnly: true },
];

async function* walk(dir: string): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (source.test(entry.name) && !ignored.test(entry.name)) yield path;
  }
}

const findings: string[] = [];
let scanned = 0;
for (const dir of roots) {
  for await (const path of walk(join(root, dir))) {
    if (path.endsWith("check-static.ts")) continue;
    scanned++;
    const text = await readFile(path, "utf8");
    const component = path.includes("/src/components/");
    for (const rule of rules) {
      if (rule.componentsOnly && !component) continue;
      for (const match of text.matchAll(new RegExp(rule.pattern.source, "g"))) {
        const line = text.slice(0, match.index).split("\n").length;
        findings.push(`${relative(root, path)}:${line}: ${rule.message} (${match[0]})`);
      }
    }
  }
}

const packageFiles = [
  "package.json",
  "packages/ui/package.json",
  "apps/docs/package.json",
  "tooling/upstream/package.json",
  "tooling/quality/package.json",
];
for (const file of packageFiles) {
  const pkg = JSON.parse(await readFile(join(root, file), "utf8")) as {
    scripts?: Record<string, string>;
  };
  for (const [name, command] of Object.entries(pkg.scripts ?? {})) {
    if (/\b(?:node|npm|npx|pnpm|yarn|vp)\b/.test(command)) {
      findings.push(`${file}: script "${name}" bypasses Bun (${command})`);
    }
  }
}

const lock = readJson<UpstreamLock>(LOCK_PATH);
const noticePath = join(ROOT, "packages/ui/NOTICE.md");
const recordedCommit = noticeCommit(await readFile(noticePath, "utf8"));
if (recordedCommit !== lock.commit) {
  findings.push(
    `packages/ui/NOTICE.md: upstream commit ${recordedCommit ?? "<missing>"} does not match ${lock.commit}`,
  );
}
findings.push(...inspectSyncedFiles(ROOT, lock.files));
if (existsSync(join(TOOLING_DIR, SYNC_IN_PROGRESS))) {
  findings.push(`tooling/upstream/${SYNC_IN_PROGRESS}: interrupted upstream sync`);
}

for (const dir of scriptRoots) {
  for await (const path of walk(join(root, dir))) {
    if (path.endsWith("check-static.ts")) continue;
    scanned++;
    const text = await readFile(path, "utf8");
    const shebang = (text.split("\n", 1)[0] ?? "").trim();
    if (shebang.startsWith("#!") && shebang !== "#!/usr/bin/env bun") {
      findings.push(`${relative(root, path)}:1: script shebang is not Bun (${shebang})`);
    }
    for (const match of text.matchAll(new RegExp(nonBunCommand.source, "g"))) {
      const line = text.slice(0, match.index).split("\n").length;
      findings.push(`${relative(root, path)}:${line}: non-Bun command (${match[0]})`);
    }
  }
}

for (const file of commandFiles) {
  const text = await readFile(join(root, file), "utf8");
  for (const match of text.matchAll(new RegExp(nonBunCommand.source, "g"))) {
    const line = text.slice(0, match.index).split("\n").length;
    findings.push(`${file}:${line}: non-Bun command (${match[0]})`);
  }
}

for (const entry of await readdir(join(root, ".github/workflows"), { withFileTypes: true })) {
  if (!entry.isFile() || !/\.ya?ml$/.test(entry.name)) continue;
  const file = `.github/workflows/${entry.name}`;
  const lines = (await readFile(join(root, file), "utf8")).split("\n");
  let blockIndent = -1;
  for (let index = 0; index < lines.length; index++) {
    const line = lines[index] ?? "";
    const action = line.match(/^\s*(?:-\s+)?uses:\s*(\S+)/);
    if (action) {
      const ref = action[1] ?? "";
      if (!ref.startsWith("./") && !/@[0-9a-f]{40}$/.test(ref)) {
        findings.push(`${file}:${index + 1}: action is not pinned to a commit SHA (${ref})`);
      }
    }
    if (blockIndent >= 0) {
      if (line.trim() === "") continue;
      const indent = line.length - line.trimStart().length;
      if (indent <= blockIndent) blockIndent = -1;
      else {
        if (nonBunCommand.test(line)) {
          findings.push(`${file}:${index + 1}: workflow run bypasses Bun (${line.trim()})`);
        }
        continue;
      }
    }
    const match = line.match(/^(\s*)(?:-\s+)?run:\s*(.*)$/);
    if (!match) continue;
    const value = (match[2] ?? "").trim().replace(/^["']|["']$/g, "");
    if (/^[|>]/.test(value)) {
      blockIndent = (match[1] ?? "").length;
    } else if (nonBunCommand.test(value)) {
      findings.push(`${file}:${index + 1}: workflow run bypasses Bun (${value})`);
    }
  }
}

if (findings.length > 0) {
  console.error(findings.join("\n"));
  console.error(`\nStatic audit: ${findings.length} finding(s) in ${scanned} files.`);
  process.exit(1);
}
console.log(`Static audit: ${scanned} files clean.`);
