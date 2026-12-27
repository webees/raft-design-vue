export const AUDIT_SCHEMA_VERSION = 2;
export const AUDIT_RULES_VERSION = 3;

type AuditFileStatus = "pending" | "reviewed";
type AuditTaskStatus = "pending" | "in_progress" | "done" | "blocked";
type AuditQueueId = "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H";
type AuditDimensionStatus = "covered" | "partial" | "uncovered";
type AuditDimensionId =
  | "upstream-semantics"
  | "public-api"
  | "vue-behavior"
  | "lifecycle"
  | "accessibility"
  | "cross-browser-mobile"
  | "ssr-cross-window"
  | "performance-size"
  | "test-validity"
  | "complexity"
  | "tooling-generators"
  | "dependency-license"
  | "ci-release"
  | "bilingual-documentation"
  | "audit-tooling";

export interface AuditFileEntry {
  path: string;
  sha256: string;
  status: AuditFileStatus;
  reviewedAt?: string;
  reviewedBy?: string;
  inputs?: AuditFileInputs;
  invalidationReasons?: string[];
  legacyReview?: AuditLegacyReview;
  issues: string[];
}

export interface AuditFileInputs {
  rules: string;
  upstream: string;
  dependencies: string;
  generators: string;
}

interface AuditLegacyReview {
  schemaVersion: number;
  status?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  inputs?: AuditFileInputs;
}

interface AuditWaiver {
  scope: string;
  reason: string;
  approvedBy: string;
  expiresWhen: string;
}

interface AuditTask {
  id: string;
  priority: string;
  status: AuditTaskStatus;
  evidence: string[];
  [key: string]: unknown;
}

interface AuditQueueEntry {
  id: string;
  reason: string;
  requiredInput?: string;
  recoveryCommand?: string;
}

interface AuditDimension {
  id: AuditDimensionId;
  status: AuditDimensionStatus;
  scope: string;
  method: string;
  evidence: string[];
  untested: string[];
  reopenWhen: string;
}

export interface AuditState {
  schemaVersion: number;
  rulesVersion: number;
  upstreamCommit: string;
  tasks: AuditTask[];
  files: AuditFileEntry[];
  waivers?: AuditWaiver[];
  queues?: Record<AuditQueueId, AuditQueueEntry[]>;
  dimensions?: AuditDimension[];
}

export interface AuditSnapshot {
  upstreamCommit: string;
  files: readonly string[];
  hashes: ReadonlyMap<string, string>;
  inputs: ReadonlyMap<string, AuditFileInputs>;
}

export interface AuditInspection {
  errors: string[];
  pending: string[];
  pendingReasons: Record<string, string[]>;
}

const taskStatuses = new Set<AuditTaskStatus>(["pending", "in_progress", "done", "blocked"]);
const fileStatuses = new Set<AuditFileStatus>(["pending", "reviewed"]);
const queueIds = [
  "A",
  "B",
  "C",
  "D",
  "E",
  "F",
  "G",
  "H",
] as const satisfies readonly AuditQueueId[];
const dimensionStatuses = new Set<AuditDimensionStatus>(["covered", "partial", "uncovered"]);
const dimensionIds = [
  "upstream-semantics",
  "public-api",
  "vue-behavior",
  "lifecycle",
  "accessibility",
  "cross-browser-mobile",
  "ssr-cross-window",
  "performance-size",
  "test-validity",
  "complexity",
  "tooling-generators",
  "dependency-license",
  "ci-release",
  "bilingual-documentation",
  "audit-tooling",
] as const satisfies readonly AuditDimensionId[];
const priorities = new Set(["P0", "P1", "P2", "P3"]);
const sha256Pattern = /^[0-9a-f]{64}$/;
const commitPattern = /^[0-9a-f]{40}$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const nonEmptyString = (value: unknown): value is string =>
  typeof value === "string" && value.trim().length > 0;
const isCommandOnlyReviewer = (value: string) =>
  /\b(?:bun|node|npm|pnpm|yarn)\b.*--review\b/i.test(value);

const isSafeRelativePath = (value: string) =>
  value.length > 0 &&
  !value.startsWith("/") &&
  !value.includes("\\") &&
  !value.split("/").includes("..") &&
  value === value.replace(/^\.\//, "");

const isAuditFileInputs = (value: unknown): value is AuditFileInputs =>
  isRecord(value) &&
  sha256Pattern.test(String(value.rules ?? "")) &&
  sha256Pattern.test(String(value.upstream ?? "")) &&
  sha256Pattern.test(String(value.dependencies ?? "")) &&
  sha256Pattern.test(String(value.generators ?? ""));

const sameAuditFileInputs = (left: AuditFileInputs, right: AuditFileInputs) =>
  left.rules === right.rules &&
  left.upstream === right.upstream &&
  left.dependencies === right.dependencies &&
  left.generators === right.generators;

const changedInputReasons = (previous: AuditFileInputs, current: AuditFileInputs): string[] => {
  const reasons: string[] = [];
  if (previous.rules !== current.rules) reasons.push("Audit rules version changed");
  if (previous.upstream !== current.upstream) reasons.push("Relevant upstream inputs changed");
  if (previous.dependencies !== current.dependencies) {
    reasons.push("Direct, transitive, or locked dependencies changed");
  }
  if (previous.generators !== current.generators) {
    reasons.push("Audit or source generators changed");
  }
  return reasons;
};

export function validateAuditStateShape(value: unknown): {
  state?: AuditState;
  errors: string[];
} {
  if (!isRecord(value)) return { errors: ["Audit state must be a JSON object"] };
  const errors: string[] = [];
  if (value.schemaVersion !== AUDIT_SCHEMA_VERSION) {
    errors.push(`Unsupported schemaVersion ${String(value.schemaVersion)}`);
  }
  if (value.rulesVersion !== AUDIT_RULES_VERSION) {
    errors.push(`Unsupported rulesVersion ${String(value.rulesVersion)}`);
  }
  if (
    !nonEmptyString(value.upstreamCommit) ||
    !commitPattern.test(value.upstreamCommit) ||
    /^0+$/.test(value.upstreamCommit)
  ) {
    errors.push("upstreamCommit must be a non-zero 40-character lowercase SHA");
  }
  const tasks = Array.isArray(value.tasks) ? value.tasks : [];
  const files = Array.isArray(value.files) ? value.files : [];
  const waivers = Array.isArray(value.waivers) ? value.waivers : [];
  const queues = value.queues;
  const dimensions = Array.isArray(value.dimensions) ? value.dimensions : [];
  if (!Array.isArray(value.tasks)) errors.push("tasks must be an array");
  if (!Array.isArray(value.files)) errors.push("files must be an array");
  if (value.waivers !== undefined && !Array.isArray(value.waivers)) {
    errors.push("waivers must be an array when present");
  }
  if (queues !== undefined && !isRecord(queues))
    errors.push("queues must be an object when present");
  if (value.dimensions !== undefined && !Array.isArray(value.dimensions)) {
    errors.push("dimensions must be an array when present");
  }
  if (errors.length > 0) return { errors };

  const taskIds = new Set<string>();
  tasks.forEach((task, index) => {
    if (!isRecord(task)) {
      errors.push(`tasks[${index}] must be an object`);
      return;
    }
    const id = task.id;
    if (!nonEmptyString(id)) errors.push(`tasks[${index}].id is missing`);
    else if (taskIds.has(id)) errors.push(`Duplicate task id ${id}`);
    else taskIds.add(id);
    if (!priorities.has(String(task.priority))) {
      errors.push(`tasks[${index}] has invalid priority ${String(task.priority)}`);
    }
    if (!taskStatuses.has(task.status as AuditTaskStatus)) {
      errors.push(`tasks[${index}] has invalid status ${String(task.status)}`);
    }
    if (!Array.isArray(task.evidence) || task.evidence.some((item) => !nonEmptyString(item))) {
      errors.push(`tasks[${index}].evidence must contain non-empty strings`);
    } else if (task.status === "done" && task.evidence.length === 0) {
      errors.push(`Done task ${String(id)} has no evidence`);
    }
    if (
      task.paths !== undefined &&
      (!Array.isArray(task.paths) || task.paths.some((path) => !nonEmptyString(path)))
    ) {
      errors.push(`tasks[${index}].paths must contain non-empty strings`);
    }
    if (
      task.reopenReasons !== undefined &&
      (!Array.isArray(task.reopenReasons) ||
        task.reopenReasons.length === 0 ||
        task.reopenReasons.some((reason) => !nonEmptyString(reason)))
    ) {
      errors.push(`tasks[${index}].reopenReasons must contain non-empty strings`);
    }
  });
  waivers.forEach((waiver, index) => {
    if (!isRecord(waiver)) {
      errors.push(`waivers[${index}] must be an object`);
      return;
    }
    for (const key of ["scope", "reason", "approvedBy", "expiresWhen"] as const) {
      if (!nonEmptyString(waiver[key])) errors.push(`waivers[${index}].${key} is missing`);
    }
  });
  if (isRecord(queues)) {
    const queueKeys = Object.keys(queues);
    const queueEntryIds = new Set<string>();
    if (queueKeys.length !== queueIds.length || queueIds.some((id) => !(id in queues))) {
      errors.push(`queues must contain exactly ${queueIds.join(", ")}`);
    }
    for (const queueId of queueIds) {
      const entries = queues[queueId];
      if (!Array.isArray(entries)) {
        errors.push(`queues.${queueId} must be an array`);
        continue;
      }
      entries.forEach((entry, index) => {
        if (!isRecord(entry)) {
          errors.push(`queues.${queueId}[${index}] must be an object`);
          return;
        }
        if (!nonEmptyString(entry.id)) errors.push(`queues.${queueId}[${index}].id is missing`);
        else if (queueEntryIds.has(entry.id)) errors.push(`Duplicate queue id ${entry.id}`);
        else queueEntryIds.add(entry.id);
        if (!nonEmptyString(entry.reason)) {
          errors.push(`queues.${queueId}[${index}].reason is missing`);
        }
        if (entry.requiredInput !== undefined && !nonEmptyString(entry.requiredInput)) {
          errors.push(`queues.${queueId}[${index}].requiredInput must be a non-empty string`);
        }
        if (entry.recoveryCommand !== undefined && !nonEmptyString(entry.recoveryCommand)) {
          errors.push(`queues.${queueId}[${index}].recoveryCommand must be a non-empty string`);
        }
        if (
          queueId === "H" &&
          (!nonEmptyString(entry.requiredInput) || !nonEmptyString(entry.recoveryCommand))
        ) {
          errors.push(`queues.H[${index}] must include requiredInput and recoveryCommand`);
        }
      });
    }
  }
  const dimensionIdsSeen = new Set<string>();
  dimensions.forEach((dimension, index) => {
    if (!isRecord(dimension)) {
      errors.push(`dimensions[${index}] must be an object`);
      return;
    }
    const id = dimension.id;
    if (!dimensionIds.includes(id as AuditDimensionId)) {
      errors.push(`dimensions[${index}].id is invalid`);
    } else if (dimensionIdsSeen.has(String(id))) {
      errors.push(`Duplicate audit dimension ${String(id)}`);
    } else {
      dimensionIdsSeen.add(String(id));
    }
    if (!dimensionStatuses.has(dimension.status as AuditDimensionStatus)) {
      errors.push(`dimensions[${index}].status is invalid`);
    }
    for (const key of ["scope", "method", "reopenWhen"] as const) {
      if (!nonEmptyString(dimension[key])) errors.push(`dimensions[${index}].${key} is missing`);
    }
    for (const key of ["evidence", "untested"] as const) {
      const items = dimension[key];
      if (!Array.isArray(items) || items.some((item) => !nonEmptyString(item))) {
        errors.push(`dimensions[${index}].${key} must contain non-empty strings`);
      }
    }
    if (
      dimension.status === "covered" &&
      Array.isArray(dimension.evidence) &&
      dimension.evidence.length === 0
    ) {
      errors.push(`Covered audit dimension ${String(id)} has no evidence`);
    }
  });
  if (
    value.dimensions !== undefined &&
    (dimensions.length !== dimensionIds.length ||
      dimensionIds.some((id) => !dimensionIdsSeen.has(id)))
  ) {
    errors.push("dimensions must cover the complete audit dimension set exactly once");
  }

  const paths = new Set<string>();
  files.forEach((entry, index) => {
    if (!isRecord(entry)) {
      errors.push(`files[${index}] must be an object`);
      return;
    }
    const path = entry.path;
    if (!nonEmptyString(path) || !isSafeRelativePath(path)) {
      errors.push(`files[${index}].path is not a safe relative path`);
    } else if (paths.has(path)) {
      errors.push(`Duplicate audited path ${path}`);
    } else paths.add(path);
    if (!sha256Pattern.test(String(entry.sha256))) {
      errors.push(`files[${index}].sha256 is invalid`);
    }
    if (!fileStatuses.has(entry.status as AuditFileStatus)) {
      errors.push(`files[${index}].status is invalid`);
    }
    if (!Array.isArray(entry.issues) || entry.issues.some((item) => !nonEmptyString(item))) {
      errors.push(`files[${index}].issues must contain non-empty strings`);
    }
    if (entry.status === "reviewed") {
      if (!datePattern.test(String(entry.reviewedAt ?? ""))) {
        errors.push(`files[${index}] reviewed entry is missing reviewedAt`);
      }
      if (!nonEmptyString(entry.reviewedBy)) {
        errors.push(`files[${index}] reviewed entry is missing reviewedBy`);
      } else if (isCommandOnlyReviewer(entry.reviewedBy)) {
        errors.push(`files[${index}].reviewedBy cannot be a review command string`);
      }
      if (!isAuditFileInputs(entry.inputs)) {
        errors.push(`files[${index}] reviewed entry is missing current audit inputs`);
      }
    } else {
      if (entry.reviewedAt !== undefined && !datePattern.test(String(entry.reviewedAt))) {
        errors.push(`files[${index}].reviewedAt is invalid`);
      }
      if (entry.reviewedBy !== undefined && !nonEmptyString(entry.reviewedBy)) {
        errors.push(`files[${index}].reviewedBy must be a non-empty string`);
      }
      if (entry.inputs !== undefined && !isAuditFileInputs(entry.inputs)) {
        errors.push(`files[${index}].inputs is invalid`);
      }
    }
    if (
      entry.invalidationReasons !== undefined &&
      (!Array.isArray(entry.invalidationReasons) ||
        entry.invalidationReasons.length === 0 ||
        entry.invalidationReasons.some((reason) => !nonEmptyString(reason)))
    ) {
      errors.push(`files[${index}].invalidationReasons must contain non-empty strings`);
    }
    if (entry.legacyReview !== undefined) {
      if (
        !isRecord(entry.legacyReview) ||
        !Number.isInteger(entry.legacyReview.schemaVersion) ||
        Number(entry.legacyReview.schemaVersion) < 1
      ) {
        errors.push(`files[${index}].legacyReview is invalid`);
      } else if (
        entry.legacyReview.inputs !== undefined &&
        !isAuditFileInputs(entry.legacyReview.inputs)
      ) {
        errors.push(`files[${index}].legacyReview.inputs is invalid`);
      }
    }
  });

  return errors.length > 0 ? { errors } : { state: value as unknown as AuditState, errors };
}

export function migrateAuditState(value: unknown): { state?: AuditState; errors: string[] } {
  if (!isRecord(value)) return { errors: ["Audit state must be an object"] };
  if (value.schemaVersion === AUDIT_SCHEMA_VERSION) return validateAuditStateShape(value);
  if (value.schemaVersion !== 1 || !Array.isArray(value.files)) {
    return { errors: [`Unsupported audit schemaVersion ${String(value.schemaVersion)}`] };
  }

  const files = value.files.map((entry, index): unknown => {
    if (!isRecord(entry)) return entry;
    const wasReviewed = entry.status === "reviewed";
    const { reviewedAt, reviewedBy, inputs, ...preserved } = entry;
    const reviewer = typeof reviewedBy === "string" ? reviewedBy.trim() : "";
    const commandOnlyReview = isCommandOnlyReviewer(reviewer);
    const invalidationReason = !wasReviewed
      ? `Schema v1 pending review remains pending during migration (record ${index})`
      : inputs === undefined
        ? !reviewer
          ? "Schema v1 reviewed record has no reviewer provenance or input-bound evidence"
          : commandOnlyReview
            ? "Schema v1 reviewed record has only a review command string, not review provenance"
            : "Schema v1 reviewed record has metadata but no input-bound evidence"
        : "Schema v1 reviewed record requires schema v2 evidence and re-review";
    return {
      ...preserved,
      status: "pending",
      legacyReview: {
        schemaVersion: 1,
        status: entry.status,
        ...(reviewedAt === undefined ? {} : { reviewedAt }),
        ...(reviewedBy === undefined ? {} : { reviewedBy }),
        ...(inputs === undefined ? {} : { inputs }),
      },
      invalidationReasons: [
        ...new Set([
          ...(Array.isArray(entry.invalidationReasons)
            ? entry.invalidationReasons.filter(
                (reason): reason is string => typeof reason === "string" && reason.length > 0,
              )
            : []),
          invalidationReason,
        ]),
      ],
    };
  });

  return validateAuditStateShape({
    ...value,
    schemaVersion: AUDIT_SCHEMA_VERSION,
    rulesVersion: AUDIT_RULES_VERSION,
    upstreamCommit:
      typeof value.upstreamCommit === "string" ? value.upstreamCommit : "0".repeat(40),
    files,
  });
}

export function inspectAuditState(state: AuditState, snapshot: AuditSnapshot): AuditInspection {
  const shape = validateAuditStateShape(state);
  if (shape.errors.length > 0) {
    return { errors: shape.errors, pending: [], pendingReasons: {} };
  }

  const errors: string[] = [];
  const pending: string[] = [];
  const pendingReasons: Record<string, string[]> = {};
  if (!commitPattern.test(snapshot.upstreamCommit) || /^0+$/.test(snapshot.upstreamCommit)) {
    errors.push("Snapshot upstreamCommit must be a non-zero 40-character lowercase SHA");
  }
  if (state.upstreamCommit !== snapshot.upstreamCommit) {
    errors.push(
      `Upstream commit mismatch: state ${state.upstreamCommit}, lock ${snapshot.upstreamCommit}`,
    );
  }

  const current = new Set(snapshot.files);
  const recorded = new Set<string>();
  for (const entry of state.files) {
    recorded.add(entry.path);
    if (!current.has(entry.path)) {
      errors.push(`Removed (${entry.path})`);
      continue;
    }
    const actual = snapshot.hashes.get(entry.path);
    if (!actual) {
      errors.push(`Missing hash (${entry.path})`);
      continue;
    }
    if (entry.status === "pending") {
      pending.push(entry.path);
      pendingReasons[entry.path] = entry.invalidationReasons ?? ["Marked pending for re-review"];
      continue;
    }
    const reasons: string[] = [];
    if (actual !== entry.sha256) reasons.push("Local file content changed");
    const currentInputs = snapshot.inputs.get(entry.path);
    if (!currentInputs) {
      reasons.push("Current audit inputs are unavailable; conservative invalidation required");
    } else if (!entry.inputs) {
      reasons.push("Reviewed entry lacks bound audit inputs");
    } else if (!sameAuditFileInputs(entry.inputs, currentInputs)) {
      reasons.push(...changedInputReasons(entry.inputs, currentInputs));
    }
    if (reasons.length > 0) {
      pending.push(entry.path);
      pendingReasons[entry.path] = reasons;
    }
  }

  const unrecorded = snapshot.files.filter((path) => !recorded.has(path));
  if (unrecorded.length > 0) errors.push(`Unrecorded (${unrecorded.join(", ")})`);
  for (const task of state.tasks) {
    if (task.status !== "done") continue;
    const related = pending.filter((path) => taskDependsOnPath(task, path));
    if (related.length > 0) {
      errors.push(
        `Completed task ${task.id} depends on pending files: ${related.slice(0, 5).join(", ")}`,
      );
    }
  }
  return { errors, pending, pendingReasons };
}

const taskDependsOnPath = (task: AuditTask, path: string): boolean => {
  const paths = Array.isArray(task.paths)
    ? task.paths.filter((value): value is string => typeof value === "string")
    : [];
  return (
    paths.length === 0 ||
    paths.some((scope) => {
      const normalized = scope.replace(/\/$/, "");
      return path === normalized || path.startsWith(`${normalized}/`);
    })
  );
};

export function reconcileAuditTasks(
  state: AuditState,
  files: readonly AuditFileEntry[],
): AuditTask[] {
  const pending = files.filter((entry) => entry.status === "pending").map((entry) => entry.path);
  return state.tasks.map((task) => {
    if (task.status !== "done") return task;
    const related = pending.filter((path) => taskDependsOnPath(task, path));
    if (related.length === 0) return task;
    return {
      ...task,
      status: "pending",
      reopenReasons: [
        `Input-bound review invalidated ${related.length} related file${
          related.length === 1 ? "" : "s"
        }`,
      ],
    };
  });
}

export function verifyCurrentReviewInputs(
  reviewedSnapshot: AuditSnapshot,
  currentSnapshot: AuditSnapshot,
  targets: readonly string[],
): string[] {
  const errors: string[] = [];
  if (reviewedSnapshot.upstreamCommit !== currentSnapshot.upstreamCommit) {
    errors.push("Upstream snapshot changed while files were under review");
  }
  for (const target of targets) {
    const reviewedHash = reviewedSnapshot.hashes.get(target);
    const currentHash = currentSnapshot.hashes.get(target);
    const reviewedInputs = reviewedSnapshot.inputs.get(target);
    const currentInputs = currentSnapshot.inputs.get(target);
    if (
      reviewedHash !== currentHash ||
      !reviewedInputs ||
      !currentInputs ||
      !sameAuditFileInputs(reviewedInputs, currentInputs)
    ) {
      errors.push(`Review inputs changed before signing: ${target}`);
    }
  }
  return errors;
}

export function reconcileAuditFiles(
  state: AuditState,
  snapshot: AuditSnapshot,
  options: { preserveRemoved?: boolean } = {},
): AuditFileEntry[] {
  const current = new Set(snapshot.files);
  const next = new Map<string, AuditFileEntry>();
  for (const entry of state.files) {
    if (!current.has(entry.path)) {
      if (options.preserveRemoved !== false) next.set(entry.path, entry);
      continue;
    }
    const sha256 = snapshot.hashes.get(entry.path);
    if (!sha256) continue;
    if (entry.status === "pending") {
      next.set(entry.path, { ...entry, sha256 });
      continue;
    }
    const currentInputs = snapshot.inputs.get(entry.path);
    const reasons: string[] = [];
    if (entry.sha256 !== sha256) reasons.push("Local file content changed");
    if (!currentInputs) {
      reasons.push("Current audit inputs are unavailable; conservative invalidation required");
    } else if (!entry.inputs) {
      reasons.push("Reviewed entry lacks bound audit inputs");
    } else if (!sameAuditFileInputs(entry.inputs, currentInputs)) {
      reasons.push(...changedInputReasons(entry.inputs, currentInputs));
    }
    if (reasons.length === 0) {
      next.set(entry.path, entry);
      continue;
    }
    next.set(entry.path, {
      ...entry,
      sha256,
      status: "pending",
      invalidationReasons: reasons,
    });
  }
  for (const path of snapshot.files) {
    if (next.has(path)) continue;
    const sha256 = snapshot.hashes.get(path);
    if (sha256) {
      next.set(path, {
        path,
        sha256,
        status: "pending",
        invalidationReasons: ["New audited file requires initial review"],
        issues: [],
      });
    }
  }
  return [...next.values()].sort((a, b) => a.path.localeCompare(b.path));
}

export function reviewExactFiles(
  state: AuditState,
  snapshot: AuditSnapshot,
  targets: readonly string[],
  reviewedAt: string,
  reviewedBy: string,
): { files: AuditFileEntry[]; errors: string[] } {
  const errors: string[] = [];
  if (targets.length === 0) errors.push("At least one exact audited file is required");
  if (!nonEmptyString(reviewedBy)) errors.push("reviewedBy must be non-empty");
  else if (isCommandOnlyReviewer(reviewedBy)) {
    errors.push("reviewedBy must identify a reviewer/source, not a review command");
  }
  if (!datePattern.test(reviewedAt)) errors.push("reviewedAt must use YYYY-MM-DD");
  if (state.upstreamCommit !== snapshot.upstreamCommit) {
    errors.push("Cannot review files against a different upstream snapshot");
  }
  const current = new Set(snapshot.files);
  const files = reconcileAuditFiles(state, snapshot);
  const byPath = new Map(files.map((entry) => [entry.path, entry]));
  for (const target of targets) {
    if (!current.has(target) || !byPath.has(target)) {
      errors.push(`No audited file exactly matches: ${target}`);
      continue;
    }
    const entry = byPath.get(target);
    const sha256 = snapshot.hashes.get(target);
    const inputs = snapshot.inputs.get(target);
    if (!entry || !sha256 || !inputs) {
      errors.push(`Missing current content for: ${target}`);
      continue;
    }
    const { invalidationReasons: _reasons, ...currentEntry } = entry;
    byPath.set(target, {
      ...currentEntry,
      sha256,
      status: "reviewed",
      reviewedAt,
      reviewedBy,
      inputs,
    });
  }
  return {
    files: [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path)),
    errors,
  };
}
