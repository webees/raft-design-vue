import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { writeAuditState } from "./audit-state-io";
import { validateAuditStateShape, type AuditFileEntry, type AuditState } from "./audit-state-lib";

const root = resolve(import.meta.dirname, "../..");
const statePath = resolve(import.meta.dirname, "audit-state.json");
const packagePath = "packages/ui/package.json";
const changelogPath = "packages/ui/CHANGELOG.md";
const changesetDirectory = ".changeset";
const releasePaths = [packagePath, changelogPath, changesetDirectory];

const git = (args: string[]) =>
  execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trimEnd();
const gitRaw = (args: string[]) => execFileSync("git", ["-C", root, ...args], { encoding: "utf8" });

const sha256 = (value: string | Buffer) => createHash("sha256").update(value).digest("hex");

const fail = (message: string): never => {
  console.error(`Release version rejected: ${message}`);
  process.exit(1);
};

if (git(["status", "--porcelain"]) !== "") {
  fail("the working tree must be clean before running Changesets");
}
const state = JSON.parse(readFileSync(statePath, "utf8")) as AuditState;
const validated = validateAuditStateShape(state);
const validState = validated.state ?? fail(validated.errors.join("; "));

const oldPackageText = git(["show", `HEAD:${packagePath}`]);
const oldChangelog = gitRaw(["show", `HEAD:${changelogPath}`]);

execFileSync(process.execPath, [resolve(root, "node_modules/@changesets/cli/bin.js"), "version"], {
  cwd: root,
  stdio: "inherit",
});

const status = git(["status", "--porcelain"]).split("\n").filter(Boolean);
if (status.length === 0) fail("Changesets produced no changes");

const changed = git(["diff", "--name-status", "--find-renames", "HEAD", "--", ...releasePaths])
  .split("\n")
  .filter(Boolean)
  .map((line) => {
    const [code, ...paths] = line.split("\t");
    return { code: code ?? "", paths };
  });

const allowedChanged = new Set([packagePath, changelogPath]);
const removedChangesets: string[] = [];
for (const entry of changed) {
  const [from] = entry.paths;
  if (entry.code === "M" && from && allowedChanged.has(from)) continue;
  if (
    entry.code === "D" &&
    from?.startsWith(`${changesetDirectory}/`) &&
    from.endsWith(".md") &&
    from !== `${changesetDirectory}/README.md`
  ) {
    removedChangesets.push(from);
    continue;
  }
  fail(`unexpected release metadata change: ${entry.code} ${entry.paths.join(" -> ")}`);
}
if (removedChangesets.length === 0) fail("no consumed Changesets were found");

const newPackageText = readFileSync(resolve(root, packagePath), "utf8");
const oldPackage = JSON.parse(oldPackageText) as Record<string, unknown>;
const newPackage = JSON.parse(newPackageText) as Record<string, unknown>;
const newVersion = newPackage.version;
if (typeof newVersion !== "string" || newVersion.length === 0) {
  fail("packages/ui/package.json has no valid version");
}
const comparablePackage = { ...newPackage, version: oldPackage.version };
if (JSON.stringify(comparablePackage) !== JSON.stringify(oldPackage)) {
  fail("packages/ui/package.json changed outside the version field");
}
if (oldPackage.version === newVersion) fail("the package version did not increase");

const newChangelog = readFileSync(resolve(root, changelogPath), "utf8");
const title = "# @webees/raft-design-vue";
const oldBody = oldChangelog.startsWith(`${title}\n\n`)
  ? oldChangelog.slice(title.length + 2)
  : fail("unexpected CHANGELOG header");
if (!newChangelog.startsWith(`${title}\n\n## ${newVersion}\n`)) {
  fail(`CHANGELOG does not start with the new ${newVersion} release`);
}
if (!newChangelog.endsWith(`\n${oldBody}`)) {
  fail("existing CHANGELOG history was modified");
}
const releaseSection = newChangelog.slice(
  `${title}\n\n## ${newVersion}\n`.length,
  newChangelog.length - oldBody.length - 1,
);
if (releaseSection.trim().length === 0) fail("the new CHANGELOG section is empty");

const unexpected = status.filter((line) => {
  const path = line.slice(3);
  return path !== packagePath && path !== changelogPath && !removedChangesets.includes(path);
});
if (unexpected.length > 0) {
  fail(`unexpected files were modified: ${unexpected.join(", ")}`);
}

const reviewedAt = new Date().toISOString().slice(0, 10);
const removed = new Set(removedChangesets);
const files = validState.files
  .filter((entry) => !removed.has(entry.path))
  .map<AuditFileEntry>((entry) => {
    const absolute = resolve(root, entry.path);
    const sha256Value = sha256(readFileSync(absolute));
    if (sha256Value === entry.sha256) return entry;
    if (!allowedChanged.has(entry.path)) {
      fail(`unexpected audit hash change for ${entry.path}`);
    }
    return {
      ...entry,
      sha256: sha256Value,
      status: "reviewed",
      reviewedAt,
      reviewedBy: "bun run release:version",
      issues: [],
    };
  });
for (const path of allowedChanged) {
  if (!files.some((entry) => entry.path === path)) {
    fail(`${path} is missing from audit-state.json`);
  }
}
validState.files = files;
writeAuditState(statePath, validState);

console.log(
  `Release metadata recorded: ${oldPackage.version} -> ${newVersion}, ${removedChangesets.length} changesets consumed.`,
);
