/**
 * Recipe drift audit.
 *
 * Compares class-bearing expressions in the upstream component snapshot with
 * local `.ts` and `.tsx` implementations, and local `.vue` templates. A token
 * multiset diff catches missing classes without depending on formatting,
 * ordering or unrelated string literals.
 *
 * Usage: bun run tooling/upstream/src/audit-recipes.ts [--json] [--check]
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, extname, join, resolve, sep } from "node:path";
import ts from "typescript";

import {
  diffRecipeTokens,
  diffRecipeTokenScopes,
  recipeAuditExitCode,
  recipeClassTokenGroups,
  recipeClassTokens,
  vueClassTokenGroups,
  vueClassTokens,
} from "./recipe-audit";
import { LOCK_PATH, SPEC_DIR, WORK_DIR, readJson, walk, type UpstreamLock } from "./shared";

const upstreamRoot = join(
  WORK_DIR,
  `raft-design-${readJson<UpstreamLock>(LOCK_PATH).commit}/packages/ui/src/components`,
);
const localRoot = join(SPEC_DIR, "components");
const upstreamSourceRoot = join(
  WORK_DIR,
  `raft-design-${readJson<UpstreamLock>(LOCK_PATH).commit}/packages/ui/src`,
);
const json = process.argv.includes("--json");
const check = process.argv.includes("--check");

const sourceFiles = (dir: string) =>
  walk(
    dir,
    (file) =>
      /\.(recipes?|variants|tsx|vue|ts)$/.test(file) &&
      !file.endsWith(".d.ts") &&
      !/\.(test|spec)([-.]|$)/i.test(basename(file)),
  );

interface LocalSource {
  file: string;
  source: string;
  rootNames: ReadonlySet<string>;
}

const classTokensForFile = ({ file, source, rootNames }: LocalSource) =>
  file.endsWith(".vue") ? vueClassTokens(source) : recipeClassTokens(source, file, rootNames);

const classTokenGroupsForFile = ({ file, source, rootNames }: LocalSource) =>
  file.endsWith(".vue")
    ? vueClassTokenGroups(source)
    : recipeClassTokenGroups(source, file, rootNames);

const relativeImports = (file: string, source: string) => {
  const scripts = file.endsWith(".vue")
    ? [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1] ?? "")
    : [source];
  const imports: Array<{ specifier: string; names: string[] }> = [];
  for (const script of scripts) {
    const parsed = ts.createSourceFile(
      file,
      script,
      ts.ScriptTarget.Latest,
      true,
      file.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
    );
    const visit = (node: ts.Node) => {
      if (
        (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
        node.moduleSpecifier &&
        ts.isStringLiteral(node.moduleSpecifier) &&
        node.moduleSpecifier.text.startsWith(".")
      ) {
        const names: string[] = [];
        if (ts.isImportDeclaration(node)) {
          const bindings = node.importClause?.namedBindings;
          if (bindings && ts.isNamedImports(bindings)) {
            for (const specifier of bindings.elements) {
              names.push(specifier.propertyName?.text ?? specifier.name.text);
            }
          }
        } else if (node.exportClause && ts.isNamedExports(node.exportClause)) {
          for (const specifier of node.exportClause.elements) names.push(specifier.name.text);
        }
        imports.push({ specifier: node.moduleSpecifier.text, names });
      }
      ts.forEachChild(node, visit);
    };
    visit(parsed);
  }
  return imports;
};

const resolveImportedFile = (from: string, specifier: string, sourceRoot: string) => {
  const base = resolve(dirname(from), specifier);
  const candidates = extname(base)
    ? [base]
    : [
        `${base}.ts`,
        `${base}.tsx`,
        `${base}.vue`,
        join(base, "index.ts"),
        join(base, "index.tsx"),
        join(base, "index.vue"),
      ];
  const root = `${resolve(sourceRoot)}${sep}`;
  return candidates.find(
    (candidate) =>
      candidate.startsWith(root) &&
      /\.(tsx?|vue)$/.test(candidate) &&
      !candidate.endsWith(".d.ts") &&
      !basename(candidate).includes(".test.") &&
      existsSync(candidate),
  );
};

const withLocalDependencies = (entryFiles: string[], sourceRoot: string) => {
  const sources = new Map<string, string>();
  const rootNames = new Map<string, Set<string>>();
  const helperRoot = `${resolve(sourceRoot, "lib")}${sep}`;
  const pending = [...entryFiles];
  while (pending.length) {
    const file = pending.pop();
    if (!file || sources.has(file)) continue;
    const source = readFileSync(file, "utf8");
    sources.set(file, source);
    if (!rootNames.has(file)) rootNames.set(file, new Set());
    for (const { specifier, names } of relativeImports(file, source)) {
      const imported = resolveImportedFile(file, specifier, sourceRoot);
      if (!imported?.startsWith(helperRoot)) continue;
      const importedNames = rootNames.get(imported) ?? new Set<string>();
      for (const name of names) importedNames.add(name);
      rootNames.set(imported, importedNames);
      if (!sources.has(imported)) pending.push(imported);
    }
  }
  return [...sources].map(([file, source]) => ({
    file,
    source,
    rootNames: rootNames.get(file) ?? new Set<string>(),
  }));
};

interface Report {
  component: string;
  upstream: string;
  local: string;
  missing: string[];
  extra: string[];
}

if (!existsSync(upstreamRoot)) {
  console.error(`Upstream snapshot missing: ${upstreamRoot}`);
  process.exit(1);
}

const components = readdirSync(upstreamRoot, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const reports: Report[] = [];

for (const component of components) {
  const upstreamDir = join(upstreamRoot, component);

  const localDir = join(localRoot, component);
  if (!existsSync(localDir)) continue;
  const upstreamFiles = sourceFiles(upstreamDir);
  const localFiles = sourceFiles(localDir);
  if (!localFiles.length) continue;

  const upstreamSources = withLocalDependencies(upstreamFiles, upstreamSourceRoot);
  const localSources = withLocalDependencies(localFiles, SPEC_DIR);
  const upstreamStrings = upstreamSources.flatMap(classTokensForFile);
  const localStrings = localSources.flatMap(classTokensForFile);
  const raw = diffRecipeTokens([...new Set(upstreamStrings)], [...new Set(localStrings)]);
  const scoped = diffRecipeTokenScopes(
    upstreamSources.flatMap(classTokenGroupsForFile),
    localSources.flatMap(classTokenGroupsForFile),
  );
  const missing = [...new Set([...raw.missing, ...scoped.missing])];
  const extra = [...new Set([...raw.extra, ...scoped.extra])];
  if (!missing.length && !extra.length) continue;
  reports.push({
    component,
    upstream: upstreamFiles.map((file) => file.slice(upstreamRoot.length + 1)).join(", "),
    local: localFiles.map((file) => file.slice(localRoot.length + 1)).join(", "),
    missing,
    extra,
  });
}

if (json) {
  console.log(JSON.stringify(reports, null, 2));
} else if (check) {
  const missing = reports.filter((report) => report.missing.length > 0);
  for (const report of missing) {
    console.log(`\n## ${report.component}  (${report.upstream} → ${report.local})`);
    console.log(`  missing (${report.missing.length}): ${report.missing.join(" · ")}`);
  }
  console.log(
    missing.length
      ? `\n${missing.length} component(s) are missing upstream recipe tokens`
      : `\nRecipe check: no missing upstream tokens across ${components.length} components (${reports.length} have local adaptations)`,
  );
} else {
  for (const report of reports) {
    console.log(`\n## ${report.component}  (${report.upstream} → ${report.local})`);
    if (report.missing.length)
      console.log(`  missing (${report.missing.length}): ${report.missing.join(" · ")}`);
    if (report.extra.length)
      console.log(`  extra   (${report.extra.length}): ${report.extra.join(" · ")}`);
  }
  console.log(`\n${reports.length} of ${components.length} components differ`);
}

process.exitCode = recipeAuditExitCode(
  check,
  reports.filter((report) => report.missing.length > 0).length,
);
