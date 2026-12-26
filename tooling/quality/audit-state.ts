import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

type Status = "pending" | "reviewed";

interface FileEntry {
  path: string;
  sha256: string;
  status: Status;
  reviewedAt?: string;
  issues: string[];
}

interface AuditState {
  schemaVersion: 1;
  upstreamCommit: string;
  tasks: unknown[];
  files: FileEntry[];
}

const root = resolve(import.meta.dirname, "../..");
const statePath = resolve(import.meta.dirname, "audit-state.json");
const update = process.argv.includes("--update");
const integrityOnly = process.argv.includes("--integrity");
const reviewIndex = process.argv.indexOf("--review");
const reviewTargets = reviewIndex === -1 ? [] : process.argv.slice(reviewIndex + 1);

const generatedExclusions = [
  /^(?:CONTEXT\.md|bun\.lock)$/,
  /^tooling\/quality\/audit-state\.json$/,
  /^(?:design|tooling\/upstream\/\.work)\//,
  /^(?:node_modules|coverage)\//,
  /(?:^|\/)(?:dist|\.git)\//,
  /\/auto-imports\.d\.ts$/,
  /\/components\.d\.ts$/,
  /\.generated\.ts$/,
  /\/component-manifest\.json$/,
  /\/upstream\.lock\.json$/,
  /^packages\/ui\/src\/(?:foundation\.css|themes\.css|upstream-styles\.css|tokens(?:\.resolved)?\.json|themes\.json)$/,
];

const files = execFileSync(
  "git",
  ["-C", root, "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
  { encoding: "utf8" },
)
  .split("\0")
  .filter(Boolean)
  .filter((path) => !generatedExclusions.some((pattern) => pattern.test(path)))
  .filter((path) => existsSync(resolve(root, path)))
  .sort((a, b) => a.localeCompare(b));

const hash = (path: string) =>
  createHash("sha256")
    .update(readFileSync(resolve(root, path)))
    .digest("hex");

const writeState = (state: AuditState) => {
  writeFileSync(statePath, `${JSON.stringify(state, null, 2)}\n`);
  execFileSync("bunx", ["--bun", "biome", "format", "--write", statePath], {
    cwd: root,
    stdio: "ignore",
  });
};

const recorded = JSON.parse(readFileSync(statePath, "utf8")) as AuditState;
const previous = new Map(recorded.files.map((entry) => [entry.path, entry]));
const next = files.map<FileEntry>((path) => {
  const sha256 = hash(path);
  const old = previous.get(path);
  if (old?.sha256 === sha256) return old;
  return {
    path,
    sha256,
    status: "pending",
    issues: old?.issues ?? [],
  };
});

if (update) {
  recorded.files = next;
  writeState(recorded);
  const pending = next.filter((entry) => entry.status === "pending").length;
  console.log(`Audit state updated: ${next.length} files, ${pending} pending.`);
  process.exit(0);
}

if (reviewTargets.length) {
  const requested = new Set<string>();
  for (const target of reviewTargets) {
    const normalized = target.replace(/\/+$/, "");
    const matched = next.filter(
      (entry) => entry.path === normalized || entry.path.startsWith(`${normalized}/`),
    );
    if (matched.length === 0) {
      console.error(`No audited file matches: ${target}`);
      process.exit(1);
    }
    for (const entry of matched) requested.add(entry.path);
  }
  const reviewedAt = new Date().toISOString().slice(0, 10);
  recorded.files = next.map((entry) =>
    requested.has(entry.path) ? { ...entry, status: "reviewed", reviewedAt } : entry,
  );
  writeState(recorded);
  console.log(`Marked ${requested.size} files reviewed (${reviewedAt}).`);
  process.exit(0);
}

const expected = new Set(files);
const current = new Map(next.map((entry) => [entry.path, entry]));
const unrecorded = files.filter((path) => !previous.has(path));
const removed = recorded.files.map((entry) => entry.path).filter((path) => !expected.has(path));
const stale = files.filter((path) => {
  const entry = previous.get(path);
  return entry && entry.sha256 !== current.get(path)?.sha256;
});
const pending = next.filter((entry) => previous.has(entry.path) && entry.status === "pending");

if (unrecorded.length) console.error(`Unrecorded (${unrecorded.length}): ${unrecorded.join(", ")}`);
if (removed.length) console.error(`Removed (${removed.length}): ${removed.join(", ")}`);
if (stale.length) console.error(`Changed since review (${stale.length}): ${stale.join(", ")}`);

if (unrecorded.length || removed.length || stale.length) process.exit(1);
if (!integrityOnly && pending.length) {
  console.error(
    `Pending review (${pending.length}): ${pending.map((entry) => entry.path).join(", ")}`,
  );
  process.exit(1);
}

console.log(
  `Audit state current: ${next.length}/${files.length} files hashed, ${pending.length} pending.`,
);
