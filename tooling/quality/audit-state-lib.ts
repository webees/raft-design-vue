export const AUDIT_SCHEMA_VERSION = 1;
export const AUDIT_RULES_VERSION = 2;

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
  issues: string[];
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
}

export interface AuditInspection {
  errors: string[];
  pending: string[];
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

const isSafeRelativePath = (value: string) =>
  value.length > 0 &&
  !value.startsWith("/") &&
  !value.includes("\\") &&
  !value.split("/").includes("..") &&
  value === value.replace(/^\.\//, "");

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
    if (entry.status === "reviewed" && !datePattern.test(String(entry.reviewedAt ?? ""))) {
      errors.push(`files[${index}] reviewed entry is missing reviewedAt`);
    }
    if (entry.reviewedBy !== undefined && !nonEmptyString(entry.reviewedBy)) {
      errors.push(`files[${index}].reviewedBy must be a non-empty string`);
    }
  });

  return errors.length > 0 ? { errors } : { state: value as unknown as AuditState, errors };
}

export function inspectAuditState(state: AuditState, snapshot: AuditSnapshot): AuditInspection {
  const shape = validateAuditStateShape(state);
  if (shape.errors.length > 0) return { errors: shape.errors, pending: [] };

  const errors: string[] = [];
  const pending: string[] = [];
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
    } else if (actual !== entry.sha256 || entry.status === "pending") {
      pending.push(entry.path);
    }
  }

  const unrecorded = snapshot.files.filter((path) => !recorded.has(path));
  if (unrecorded.length > 0) errors.push(`Unrecorded (${unrecorded.join(", ")})`);
  return { errors, pending };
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
    if (entry.sha256 === sha256) {
      next.set(entry.path, entry);
      continue;
    }
    next.set(entry.path, {
      path: entry.path,
      sha256,
      status: "pending",
      issues: entry.issues,
    });
  }
  for (const path of snapshot.files) {
    if (next.has(path)) continue;
    const sha256 = snapshot.hashes.get(path);
    if (sha256) next.set(path, { path, sha256, status: "pending", issues: [] });
  }
  return [...next.values()].sort((a, b) => a.path.localeCompare(b.path));
}

export function reviewExactFiles(
  state: AuditState,
  snapshot: AuditSnapshot,
  targets: readonly string[],
  reviewedAt: string,
): { files: AuditFileEntry[]; errors: string[] } {
  const errors: string[] = [];
  if (targets.length === 0) errors.push("At least one exact audited file is required");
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
    if (!entry || !sha256) {
      errors.push(`Missing current content for: ${target}`);
      continue;
    }
    byPath.set(target, {
      ...entry,
      sha256,
      status: "reviewed",
      reviewedAt,
      reviewedBy: "bun run --cwd tooling/quality audit-state.ts --review",
    });
  }
  return { files: [...byPath.values()], errors };
}
