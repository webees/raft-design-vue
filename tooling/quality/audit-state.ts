import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { lstatSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import {
  buildAuditInputs,
  collectUpstreamFileHashes,
  type AuditComponentSource,
} from "./audit-inputs";
import { writeAuditState } from "./audit-state-io";
import {
  AUDIT_RULES_VERSION,
  AUDIT_SCHEMA_VERSION,
  inspectAuditState,
  migrateAuditState,
  reconcileAuditTasks,
  reconcileAuditFiles,
  reviewExactFiles,
  verifyCurrentReviewInputs,
  type AuditSnapshot,
  type AuditState,
} from "./audit-state-lib";

const root = resolve(process.env.RAFT_AUDIT_ROOT ?? resolve(import.meta.dirname, "../.."));
const statePath = resolve(
  process.env.RAFT_AUDIT_STATE ?? resolve(root, "tooling/quality/audit-state.json"),
);
const lockPath = resolve(root, "tooling/upstream/upstream.lock.json");
const args = process.argv.slice(2);
const update = args.includes("--update");
const integrityOnly = args.includes("--integrity");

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

const parseReviewArgs = () => {
  const remaining = [...args];
  let reviewedBy: string | undefined;
  const actorIndex = remaining.indexOf("--reviewed-by");
  if (actorIndex !== -1) {
    reviewedBy = remaining[actorIndex + 1];
    if (!reviewedBy || reviewedBy.startsWith("--")) {
      fail("--reviewed-by requires a non-empty reviewer identity");
    }
    remaining.splice(actorIndex, 2);
  }
  const reviewIndex = remaining.indexOf("--review");
  if (reviewIndex === -1) {
    if (reviewedBy) fail("--reviewed-by requires --review");
    const unexpected = remaining.filter(
      (arg) => !["--update", "--check", "--integrity"].includes(arg),
    );
    if (unexpected.length > 0) fail(`Unexpected arguments: ${unexpected.join(" ")}`);
    return { requested: false, targets: [] as string[], reviewedBy };
  }
  const prefixes = remaining.slice(0, reviewIndex);
  const unknownPrefix = prefixes.filter(
    (arg) => !["--update", "--check", "--integrity"].includes(arg),
  );
  if (unknownPrefix.length > 0) fail(`Unexpected arguments: ${unknownPrefix.join(" ")}`);
  if (remaining.includes("--update") || remaining.includes("--integrity")) {
    fail("--review cannot be combined with --update or --integrity");
  }
  const targets = remaining.slice(reviewIndex + 1);
  if (targets.some((target) => target.startsWith("--"))) {
    fail("--reviewed-by must be placed before --review or removed from the target list");
  }
  if (!reviewedBy) fail("--review requires --reviewed-by <identity>");
  return { requested: true, targets, reviewedBy };
};

const reviewRequest = parseReviewArgs();

const buildSnapshot = (): AuditSnapshot => {
  const lock = JSON.parse(readFileSync(lockPath, "utf8")) as { commit?: unknown };
  const commit = typeof lock.commit === "string" ? lock.commit : "";
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    fail("tooling/upstream/upstream.lock.json has no valid commit SHA");
  }
  const snapshotRoot = resolve(root, "tooling/upstream/.work", `raft-design-${commit}`);
  if (!statSync(snapshotRoot).isDirectory()) {
    fail(`Locked upstream snapshot is unavailable: ${snapshotRoot}`);
  }
  const manifest = JSON.parse(
    readFileSync(resolve(root, "tooling/upstream/component-manifest.json"), "utf8"),
  ) as { components?: Record<string, AuditComponentSource> };
  const components =
    manifest.components && typeof manifest.components === "object"
      ? manifest.components
      : fail("tooling/upstream/component-manifest.json has no component mapping");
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
    .sort((left, right) => left.localeCompare(right));
  const hashes = new Map(
    files.map((path) => [
      path,
      createHash("sha256")
        .update(readFileSync(resolve(root, path)))
        .digest("hex"),
    ]),
  );
  const inputs = buildAuditInputs({
    root,
    upstreamFiles: collectUpstreamFileHashes(snapshotRoot),
    components,
    files,
    hashes,
    rulesVersion: AUDIT_RULES_VERSION,
  });
  return { upstreamCommit: commit, files, hashes, inputs };
};

const snapshot = buildSnapshot();
const rawStateText = readFileSync(statePath, "utf8");
const rawState: unknown = JSON.parse(rawStateText);
const migrated = migrateAuditState(rawState);
const state = migrated.state ?? fail(migrated.errors);

const assertNoConcurrentStateChange = () => {
  if (readFileSync(statePath, "utf8") !== rawStateText) {
    fail("Audit state changed while this command was running");
  }
};

if (update) {
  const files = reconcileAuditFiles(state, snapshot, { preserveRemoved: false });
  const tasks = reconcileAuditTasks(state, files);
  const next: AuditState = {
    ...state,
    schemaVersion: AUDIT_SCHEMA_VERSION,
    rulesVersion: AUDIT_RULES_VERSION,
    upstreamCommit: snapshot.upstreamCommit,
    tasks,
    files,
  };
  assertNoConcurrentStateChange();
  writeAuditState(statePath, next);
  console.log(
    `Audit state updated: ${files.length} files, ${
      files.filter((entry) => entry.status === "pending").length
    } pending.`,
  );
  process.exit(0);
}

if (reviewRequest.requested) {
  const reviewedBy = reviewRequest.reviewedBy ?? fail("--review requires --reviewed-by <identity>");
  if (state.upstreamCommit !== snapshot.upstreamCommit) {
    fail(
      `Upstream commit mismatch before review: state ${state.upstreamCommit}, lock ${snapshot.upstreamCommit}`,
    );
  }
  const currentSnapshot = buildSnapshot();
  const changedInputs = verifyCurrentReviewInputs(snapshot, currentSnapshot, reviewRequest.targets);
  if (changedInputs.length > 0) fail(changedInputs);
  const result = reviewExactFiles(
    state,
    currentSnapshot,
    reviewRequest.targets,
    new Date().toISOString().slice(0, 10),
    reviewedBy,
  );
  if (result.errors.length > 0) fail(result.errors);
  const finalSnapshot = buildSnapshot();
  const finalChangedInputs = verifyCurrentReviewInputs(
    currentSnapshot,
    finalSnapshot,
    reviewRequest.targets,
  );
  if (finalChangedInputs.length > 0) fail(finalChangedInputs);
  const finalFiles = reconcileAuditFiles({ ...state, files: result.files }, finalSnapshot, {
    preserveRemoved: false,
  });
  const next: AuditState = {
    ...state,
    schemaVersion: AUDIT_SCHEMA_VERSION,
    rulesVersion: AUDIT_RULES_VERSION,
    upstreamCommit: finalSnapshot.upstreamCommit,
    tasks: reconcileAuditTasks(state, finalFiles),
    files: finalFiles,
  };
  assertNoConcurrentStateChange();
  writeAuditState(statePath, next);
  console.log(`Marked ${reviewRequest.targets.length} exact files reviewed.`);
  process.exit(0);
}

const inspected = inspectAuditState(state, snapshot);
for (const error of inspected.errors) console.error(error);
if (!integrityOnly) {
  for (const [path, reasons] of Object.entries(inspected.pendingReasons).slice(0, 20)) {
    console.error(`${path}: ${reasons.join("; ")}`);
  }
  if (inspected.pending.length > 20) {
    console.error(`... ${inspected.pending.length - 20} additional pending files`);
  }
}
if (inspected.errors.length > 0 || (!integrityOnly && inspected.pending.length > 0)) {
  process.exit(1);
}
console.log(
  integrityOnly
    ? `Audit state structurally valid: ${snapshot.files.length} files recorded, ${inspected.pending.length} pending; integrity does not assert review completeness.`
    : `Audit state current: ${snapshot.files.length - inspected.pending.length}/${
        snapshot.files.length
      } files reviewed, ${inspected.pending.length} pending.`,
);
