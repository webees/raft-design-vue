import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { writeAuditState } from "./audit-state-io";
import {
  AUDIT_RULES_VERSION,
  AUDIT_SCHEMA_VERSION,
  inspectAuditState,
  reconcileAuditFiles,
  reviewExactFiles,
  validateAuditStateShape,
  type AuditSnapshot,
  type AuditState,
} from "./audit-state-lib";

const root = resolve(import.meta.dirname, "../..");
const statePath = resolve(import.meta.dirname, "audit-state.json");
const lockPath = resolve(root, "tooling/upstream/upstream.lock.json");
const args = process.argv.slice(2);
const update = args.includes("--update");
const integrityOnly = args.includes("--integrity");
const reviewIndex = args.indexOf("--review");
const reviewTargets = reviewIndex === -1 ? [] : args.slice(reviewIndex + 1);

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

const fail = (messages: string | readonly string[]): never => {
  for (const message of typeof messages === "string" ? [messages] : messages) {
    console.error(message);
  }
  process.exit(1);
};

const snapshot: AuditSnapshot = (() => {
  const lock = JSON.parse(readFileSync(lockPath, "utf8")) as { commit?: unknown };
  const commit = typeof lock.commit === "string" ? lock.commit : "";
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    fail("tooling/upstream/upstream.lock.json has no valid commit SHA");
  }
  const files = execFileSync(
    "git",
    ["-C", root, "ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    { encoding: "utf8" },
  )
    .split("\0")
    .filter(Boolean)
    .filter((path) => !generatedExclusions.some((pattern) => pattern.test(path)))
    .filter((path) => {
      try {
        return lstatSync(resolve(root, path)).isFile();
      } catch {
        return false;
      }
    })
    .sort((a, b) => a.localeCompare(b));
  const hashes = new Map(
    files.map((path) => [
      path,
      createHash("sha256")
        .update(readFileSync(resolve(root, path)))
        .digest("hex"),
    ]),
  );
  return { upstreamCommit: commit, files, hashes };
})();

const rawState: unknown = JSON.parse(readFileSync(statePath, "utf8"));
const validated = validateAuditStateShape(rawState);
const state = validated.state ?? fail(validated.errors);

if (update) {
  const files = reconcileAuditFiles(state, snapshot, { preserveRemoved: false });
  const next: AuditState = {
    ...state,
    schemaVersion: AUDIT_SCHEMA_VERSION,
    rulesVersion: AUDIT_RULES_VERSION,
    upstreamCommit: snapshot.upstreamCommit,
    files,
  };
  writeAuditState(statePath, next);
  console.log(
    `Audit state updated: ${files.length} files, ${
      files.filter((entry) => entry.status === "pending").length
    } pending.`,
  );
  process.exit(0);
}

if (reviewTargets.length > 0) {
  if (state.upstreamCommit !== snapshot.upstreamCommit) {
    fail(
      `Upstream commit mismatch before review: state ${state.upstreamCommit}, lock ${snapshot.upstreamCommit}`,
    );
  }
  const result = reviewExactFiles(
    state,
    snapshot,
    reviewTargets,
    new Date().toISOString().slice(0, 10),
  );
  if (result.errors.length > 0) fail(result.errors);
  const next: AuditState = {
    ...state,
    rulesVersion: AUDIT_RULES_VERSION,
    files: result.files.filter((entry) => snapshot.hashes.has(entry.path)),
  };
  writeAuditState(statePath, next);
  console.log(`Marked ${reviewTargets.length} exact files reviewed.`);
  process.exit(0);
}

const inspected = inspectAuditState(state, snapshot);
for (const error of inspected.errors) console.error(error);
if (inspected.pending.length > 0) {
  console.error(`Pending review (${inspected.pending.length}): ${inspected.pending.join(", ")}`);
}
if (inspected.errors.length > 0 || (!integrityOnly && inspected.pending.length > 0)) {
  process.exit(1);
}
console.log(
  `Audit state current: ${snapshot.files.length - inspected.pending.length}/${
    snapshot.files.length
  } files reviewed, ${inspected.pending.length} pending.`,
);
