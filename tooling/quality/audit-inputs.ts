import { createHash } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import type { AuditFileInputs } from "./audit-state-lib";

export interface AuditComponentSource {
  status?: string;
  upstreamPath: string;
  localPath: string;
}

export interface BuildAuditInputsOptions {
  root: string;
  upstreamFiles: ReadonlyMap<string, string>;
  components: Readonly<Record<string, AuditComponentSource>>;
  files: readonly string[];
  hashes: ReadonlyMap<string, string>;
  rulesVersion: number;
}

const sharedUpstreamFiles = new Set([
  "packages/ui/src/fonts.css",
  "packages/ui/src/foundation.css",
  "packages/ui/src/index.ts",
  "packages/ui/src/styles.css",
  "packages/ui/src/themes.css",
  "packages/ui/src/themes.json",
  "packages/ui/src/tokens.json",
  "packages/ui/src/wip.ts",
]);

const generatorPrefixes = [
  "tooling/quality/",
  "tooling/upstream/src/",
  "packages/ui/scripts/",
  "apps/docs/scripts/",
];
const generatorFiles = [
  "apps/docs/rsbuild.config.ts",
  "packages/ui/auto-imports.preset.ts",
  "packages/ui/rslib.config.ts",
  "packages/ui/vitest.browser.config.ts",
  "packages/ui/vitest.config.ts",
];
const dependencyFiles = [
  "apps/docs/package.json",
  "bun.lock",
  "package.json",
  "packages/ui/package.json",
];

const sha256 = (value: string | Uint8Array) => createHash("sha256").update(value).digest("hex");

const digestPairs = (pairs: readonly (readonly [string, string])[]) =>
  sha256(
    [...pairs]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, value]) => `${key}\0${value}`)
      .join("\n"),
  );

const normalizePath = (value: string) => value.split(sep).join("/");
const isTestFile = (path: string) => /\.(?:test|spec)\.(?:ts|tsx|js|mjs)$/.test(path);

const walkFiles = (root: string, current = root): string[] => {
  if (!existsSync(current)) return [];
  return readdirSync(current)
    .sort()
    .flatMap((entry) => {
      const absolute = join(current, entry);
      if (statSync(absolute).isDirectory()) return walkFiles(root, absolute);
      return [normalizePath(relative(root, absolute))];
    });
};

export function collectUpstreamFileHashes(snapshotRoot: string): Map<string, string> {
  const hashes = new Map<string, string>();
  for (const path of walkFiles(snapshotRoot)) {
    if (normalizePath(path) === ".git") continue;
    hashes.set(path, sha256(readFileSync(join(snapshotRoot, path))));
  }
  return hashes;
}

const trimmedSpecifier = (specifier: string) => specifier.replace(/[?#].*$/, "");

const importSpecifiers = (path: string, content: string): string[] => {
  const extension = extname(path).toLowerCase();
  const specifiers = new Set<string>();
  if ([".js", ".mjs", ".ts", ".tsx", ".vue"].includes(extension)) {
    const patterns = [
      /\b(?:import|export)\s+(?:type\s+)?(?:[^;"']*?\sfrom\s+)?["']([^"']+)["']/g,
      /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g,
    ];
    for (const pattern of patterns) {
      for (const match of content.matchAll(pattern)) {
        if (match[1]) specifiers.add(match[1]);
      }
    }
  } else if (extension === ".css") {
    for (const match of content.matchAll(/@import\s+(?:url\()?["']([^"']+)["']/g)) {
      if (match[1]) specifiers.add(match[1]);
    }
  } else if (extension === ".md") {
    for (const match of content.matchAll(/\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
      if (match[1]) specifiers.add(match[1]);
    }
  }
  return [...specifiers];
};

const isLocalSpecifier = (specifier: string) =>
  specifier.startsWith("./") ||
  specifier.startsWith("../") ||
  specifier.startsWith("@/") ||
  specifier.startsWith("~/");

const resolveLocalImport = (
  root: string,
  importer: string,
  rawSpecifier: string,
): string | undefined => {
  const specifier = trimmedSpecifier(rawSpecifier);
  if (!isLocalSpecifier(specifier)) return undefined;
  const base = specifier.startsWith("@/")
    ? resolve(root, "packages/ui/src", specifier.slice(2))
    : specifier.startsWith("~/")
      ? resolve(root, specifier.slice(2))
      : resolve(root, dirname(importer), specifier);
  const candidates = [
    base,
    ...["ts", "tsx", "js", "mjs", "vue", "css", "json"].map((extension) => `${base}.${extension}`),
    ...["ts", "tsx", "js", "mjs", "vue"].map((extension) => join(base, `index.${extension}`)),
  ];
  const match = candidates.find(
    (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
  );
  return match ? normalizePath(relative(root, match)) : undefined;
};

const upstreamScope = (
  path: string,
  components: Readonly<Record<string, AuditComponentSource>>,
): { component?: AuditComponentSource; shared: boolean; conservative: boolean } => {
  const candidates = Object.values(components)
    .filter(({ status }) => status === undefined || status === "ported")
    .sort((left, right) => right.localPath.length - left.localPath.length);
  const component = candidates.find(
    ({ localPath }) => path === localPath || path.startsWith(`${localPath}/`),
  );
  if (component) return { component, shared: true, conservative: false };
  if (path.startsWith("packages/ui/src/lib/")) {
    return { shared: true, conservative: false };
  }
  return { shared: false, conservative: true };
};

const selectedUpstreamPairs = (
  files: ReadonlyMap<string, string>,
  scope: ReturnType<typeof upstreamScope>,
): [string, string][] => {
  const pairs = [...files];
  if (scope.conservative) return pairs;
  return pairs.filter(
    ([path]) =>
      (scope.component &&
        (path === scope.component.upstreamPath ||
          path.startsWith(`${scope.component.upstreamPath}/`))) ||
      (scope.shared && (path.startsWith("packages/ui/src/lib/") || sharedUpstreamFiles.has(path))),
  );
};

export function buildAuditInputs(options: BuildAuditInputsOptions): Map<string, AuditFileInputs> {
  const { root, upstreamFiles, components, files, hashes, rulesVersion } = options;
  const contentCache = new Map<string, string>();
  const readText = (path: string) => {
    const cached = contentCache.get(path);
    if (cached !== undefined) return cached;
    const content = readFileSync(join(root, path), "utf8");
    contentCache.set(path, content);
    return content;
  };
  const hashOf = (path: string) => {
    const recorded = hashes.get(path);
    if (recorded) return recorded;
    const absolute = join(root, path);
    return existsSync(absolute) ? sha256(readFileSync(absolute)) : undefined;
  };

  const rules = sha256(`raft-design-vue:audit-rules:${rulesVersion}`);
  const generatorPairs = files
    .filter(
      (path) =>
        !isTestFile(path) &&
        (generatorPrefixes.some((prefix) => path.startsWith(prefix)) ||
          generatorFiles.includes(path)),
    )
    .flatMap((path) => {
      const hash = hashOf(path);
      return hash ? [[path, hash] as [string, string]] : [];
    });
  for (const path of generatorFiles) {
    const hash = hashOf(path);
    if (hash && !generatorPairs.some(([key]) => key === path)) {
      generatorPairs.push([path, hash]);
    }
  }
  const generators = digestPairs(generatorPairs);

  const dependencyPairs = dependencyFiles.flatMap((path) => {
    const hash = hashOf(path);
    return hash ? [[path, hash] as [string, string]] : [];
  });
  const globalDependencies = digestPairs(dependencyPairs);
  const allLocalDigest = digestPairs(
    files.flatMap((path) => {
      const hash = hashes.get(path);
      return hash ? [[path, hash] as [string, string]] : [];
    }),
  );

  const dependencyClosure = (path: string): { digest: string; conservative: boolean } => {
    const visited = new Set<string>();
    const unresolved: string[] = [];
    const visit = (current: string) => {
      if (visited.has(current)) return;
      visited.add(current);
      for (const specifier of importSpecifiers(current, readText(current))) {
        if (!isLocalSpecifier(specifier)) continue;
        const dependency = resolveLocalImport(root, current, specifier);
        if (!dependency) {
          unresolved.push(`${current}:${specifier}`);
          continue;
        }
        visit(dependency);
      }
    };
    visit(path);
    visited.delete(path);
    if (unresolved.length > 0) {
      return {
        digest: digestPairs([
          ["global", globalDependencies],
          ["conservative-local", allLocalDigest],
          ["unresolved", sha256([...unresolved].sort().join("\n"))],
        ]),
        conservative: true,
      };
    }
    return {
      digest: digestPairs([
        ["global", globalDependencies],
        ...[...visited].sort().flatMap((dependency) => {
          const hash = hashOf(dependency);
          return hash ? [[dependency, hash] as [string, string]] : [];
        }),
      ]),
      conservative: false,
    };
  };

  const upstreamDigests = new Map<string, string>();
  const result = new Map<string, AuditFileInputs>();
  for (const path of files) {
    const scope = upstreamScope(path, components);
    const cacheKey = scope.component
      ? `component:${scope.component.localPath}`
      : scope.conservative
        ? "all"
        : "shared";
    let upstream = upstreamDigests.get(cacheKey);
    if (!upstream) {
      upstream = digestPairs(selectedUpstreamPairs(upstreamFiles, scope));
      upstreamDigests.set(cacheKey, upstream);
    }
    result.set(path, {
      rules,
      upstream,
      dependencies: dependencyClosure(path).digest,
      generators,
    });
  }
  return result;
}
