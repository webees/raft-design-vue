/** Pure helpers for comparing Tailwind class tokens across recipe formats. */
import ts from "typescript";

/** Collapse equivalent Tailwind spellings before comparing token multisets. */
export const normalizeRecipeToken = (value: string) =>
  value
    .replace(/data-(?!\[)([a-z0-9-]+):/g, "data-[$1]:")
    .replace(
      /data-\[state=([a-z-]+)\]:/g,
      (_match, state: string) => `data-[${state === "on" ? "pressed" : state}]:`,
    )
    .replace(
      /data-state=([a-z-]+)/g,
      (_match, state: string) => `data-${state === "on" ? "pressed" : state}`,
    )
    .replace(/(^|:)disabled:/g, "$1data-[disabled]:")
    .replace(/group-data-(?!\[)([a-z0-9-]+)\//g, "group-data-[$1]/")
    .replace(/var\[var\((--[a-z0-9-]+)\)\]/g, "var($1)")
    .replace(/\[var\((--[a-z0-9-]+)\)\]/g, "($1)")
    .replace(/\*\*:data-\[slot=([a-z0-9-]+)\]:/g, "[&_[data-slot=$1]]:")
    .replace(/\*:data-\[slot=([a-z0-9-]+)\]:/g, "[&>*[data-slot=$1]]:")
    .replace(/\*\*:data-\[slot=['"]([a-z0-9-]+)['"]\]:/g, "[&_[data-slot=$1]]:")
    .replace(/\*:data-\[slot=['"]([a-z0-9-]+)['"]\]:/g, "[&>*[data-slot=$1]]:")
    .replace(/\*\*:data-\[([a-z0-9-]+)=([a-z0-9-]+)\]:/g, "[&_[data-$1=$2]]:")
    .replace(/\[data-slot=['"]([a-z0-9-]+)['"]\]/g, "[data-slot=$1]")
    .replace(/\[class\*=['"]([^'"]+)['"]\]/g, "[class*=$1]")
    .replace(
      /(^|:)-(m(?:[trblxyse])?)-\[([^\]]+)\]$/,
      (_match, prefix: string, property: string, value: string) =>
        `${prefix}${property}-[${value.startsWith("-") ? value : `-${value}`}]`,
    );

const EXACT_UTILITIES = new Set([
  "antialiased",
  "block",
  "border",
  "collapse",
  "contents",
  "fixed",
  "flex",
  "grid",
  "hidden",
  "inline",
  "invisible",
  "isolate",
  "italic",
  "relative",
  "sticky",
  "static",
  "subpixel-antialiased",
  "sr-only",
  "table",
  "truncate",
  "underline",
  "uppercase",
  "visible",
]);
const UTILITY_PREFIXES = new Set([
  "absolute",
  "accent",
  "align",
  "animate",
  "appearance",
  "aspect",
  "auto",
  "backdrop",
  "basis",
  "bg",
  "blur",
  "border",
  "bottom",
  "break",
  "brightness",
  "caption",
  "caret",
  "col",
  "columns",
  "content",
  "contrast",
  "cursor",
  "decoration",
  "delay",
  "divide",
  "drop",
  "duration",
  "ease",
  "fill",
  "filter",
  "flex",
  "font",
  "forced",
  "gap",
  "grayscale",
  "grid",
  "group",
  "grow",
  "h",
  "hue",
  "inline",
  "inset",
  "invert",
  "items",
  "justify",
  "leading",
  "left",
  "line",
  "list",
  "m",
  "mask",
  "max",
  "mb",
  "me",
  "min",
  "mix",
  "ml",
  "mr",
  "ms",
  "mt",
  "mx",
  "my",
  "normal",
  "not",
  "object",
  "opacity",
  "order",
  "origin",
  "outline",
  "overflow",
  "overscroll",
  "p",
  "pb",
  "pe",
  "place",
  "pl",
  "pointer",
  "pr",
  "ps",
  "pt",
  "px",
  "py",
  "resize",
  "right",
  "ring",
  "rotate",
  "rounded",
  "row",
  "saturate",
  "scale",
  "scroll",
  "select",
  "self",
  "sepia",
  "shadow",
  "shrink",
  "size",
  "skew",
  "snap",
  "space",
  "stroke",
  "table",
  "text",
  "top",
  "touch",
  "tracking",
  "transform",
  "transition",
  "translate",
  "vertical",
  "w",
  "whitespace",
  "will",
  "z",
]);

const utilityAfterLastVariant = (token: string) => {
  let brackets = 0;
  let parens = 0;
  let quote = "";
  let lastVariantColon = -1;
  for (let index = 0; index < token.length; index += 1) {
    const character = token.charAt(index);
    if (quote) {
      if (character === quote) quote = "";
      continue;
    }
    if (character === "'" || character === '"') {
      quote = character;
      continue;
    }
    if (character === "[") brackets += 1;
    else if (character === "]") {
      brackets -= 1;
      if (brackets < 0) return;
    } else if (character === "(") parens += 1;
    else if (character === ")") {
      parens -= 1;
      if (parens < 0) return;
    } else if (character === ":" && brackets === 0 && parens === 0) {
      lastVariantColon = index;
    }
  }
  if (quote || brackets !== 0 || parens !== 0) return;
  return token.slice(lastVariantColon + 1);
};

const isTailwindToken = (token: string) => {
  const base = utilityAfterLastVariant(token);
  if (!base) return false;
  const utility = base.replace(/^!/, "").replace(/!$/, "");
  if (utility.startsWith("[")) return /^\[[^\]]+:.+\]$/.test(utility);
  if (EXACT_UTILITIES.has(utility)) return true;
  const unscoped = utility.startsWith("-") ? utility.slice(1) : utility;
  if (unscoped.startsWith("inline-")) {
    return ["inline-block", "inline-flex", "inline-grid", "inline-table"].includes(unscoped);
  }
  const dash = unscoped.indexOf("-");
  return dash > 0 && dash < unscoped.length - 1 && UTILITY_PREFIXES.has(unscoped.slice(0, dash));
};

const tokens = (value: string) =>
  value.split(/\s+/).map(normalizeRecipeToken).filter(isTailwindToken);
const scriptKind = (fileName: string) =>
  fileName.endsWith(".tsx") ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
const callName = (expression: ts.Expression) =>
  ts.isIdentifier(expression)
    ? expression.text
    : ts.isPropertyAccessExpression(expression)
      ? expression.name.text
      : undefined;
const propertyName = (name: ts.PropertyName) =>
  ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : undefined;
const ROOT_CALLS = new Set(["cn", "tv", "tvBase"]);
const ROOT_PROPERTIES = new Set(["class", "className"]);
const ROOT_VARIABLE = /(?:class|classes|classnames?)$/i;
const ROOT_TV_CALLS = new Set(["tv", "tvBase"]);

export interface RecipeTokenGroup {
  scope: string;
  tokens: string[];
}

/**
 * Collect Tailwind strings from recipe calls (`tv`), class helpers (`cn`) and
 * explicit class properties. Type literals, property names and default variant
 * identifiers are not classes. Referenced local declarations are resolved so
 * helpers such as `sticker(...)` and preset objects stay covered.
 */
export const recipeClassTokens = (
  source: string,
  fileName = "recipe.ts",
  rootNames: ReadonlySet<string> = new Set(),
) => recipeClassTokenGroups(source, fileName, rootNames).flatMap((group) => group.tokens);

/**
 * Group class tokens by their recipe/slot path. Each `tv` slot gets its own
 * scope so a token in another slot cannot hide a missing upstream class.
 */
export const recipeClassTokenGroups = (
  source: string,
  fileName = "recipe.ts",
  rootNames: ReadonlySet<string> = new Set(),
): RecipeTokenGroup[] => {
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    scriptKind(fileName),
  );
  const declarations = new Map<string, ts.Node>();
  const declarationCounts = new Map<string, number>();
  const importedNames = new Set<string>();
  const roots: ts.Node[] = [];

  const recordDeclaration = (name: string, declaration?: ts.Node) => {
    const count = (declarationCounts.get(name) ?? 0) + 1;
    declarationCounts.set(name, count);
    if (count === 1 && declaration) declarations.set(name, declaration);
    else declarations.delete(name);
  };
  const recordBinding = (name: ts.BindingName) => {
    if (ts.isIdentifier(name)) {
      recordDeclaration(name.text);
      return;
    }
    for (const element of name.elements) {
      if (!ts.isOmittedExpression(element)) recordBinding(element.name);
    }
  };
  const collectDeclarations = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node) && node.name) recordDeclaration(node.name.text, node);
    else if (ts.isParameter(node)) recordBinding(node.name);
    else if (ts.isVariableDeclaration(node)) {
      if (ts.isIdentifier(node.name)) recordDeclaration(node.name.text, node.initializer);
      else recordBinding(node.name);
    }
    if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
      const clause = node.importClause;
      if (clause?.name) importedNames.add(clause.name.text);
      if (clause?.namedBindings) {
        if (ts.isNamespaceImport(clause.namedBindings))
          importedNames.add(clause.namedBindings.name.text);
        else
          for (const specifier of clause.namedBindings.elements)
            importedNames.add(specifier.name.text);
      }
    }
    ts.forEachChild(node, collectDeclarations);
  };
  collectDeclarations(file);

  const findRoots = (node: ts.Node) => {
    if (ts.isCallExpression(node) && ROOT_CALLS.has(callName(node.expression) ?? "")) {
      roots.push(node);
    } else if (
      ts.isPropertyAssignment(node) &&
      ROOT_PROPERTIES.has(propertyName(node.name) ?? "")
    ) {
      roots.push(node);
    } else if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      (ROOT_VARIABLE.test(node.name.text) || rootNames.has(node.name.text))
    ) {
      roots.push(node);
    } else if (
      ts.isJsxAttribute(node) &&
      ts.isIdentifier(node.name) &&
      ROOT_PROPERTIES.has(node.name.text)
    ) {
      roots.push(node);
    }
    if (!ts.isTypeNode(node)) ts.forEachChild(node, findRoots);
  };
  findRoots(file);
  const rootSet = new Set(roots);
  const topRoots = roots.filter((root) => {
    for (let parent = root.parent; parent; parent = parent.parent) {
      if (rootSet.has(parent)) return false;
    }
    return true;
  });

  const groups = new Map<string, string[]>();
  const emit = (scope: string, values: string[]) => {
    if (values.length === 0) return;
    const bucket = groups.get(scope);
    if (bucket) bucket.push(...values);
    else groups.set(scope, [...values]);
  };
  const seen = new Map<ts.Node, Set<string>>();
  const visit = (node: ts.Node, scope: string) => {
    if (ts.isTypeNode(node)) return;
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
      emit(scope, tokens(node.text));
      return;
    }
    if (ts.isTemplateExpression(node)) {
      emit(scope, tokens(node.head.text));
      for (const span of node.templateSpans) {
        emit(scope, tokens(span.literal.text));
        visit(span.expression, scope);
      }
      return;
    }
    if (ts.isIdentifier(node)) {
      const declaration = importedNames.has(node.text) ? undefined : declarations.get(node.text);
      if (declaration) {
        const scopes = seen.get(declaration) ?? new Set<string>();
        if (!scopes.has(scope)) {
          scopes.add(scope);
          seen.set(declaration, scopes);
          visit(declaration, scope);
        }
      }
      return;
    }
    if (ts.isPropertyAssignment(node)) {
      const name = propertyName(node.name);
      if (name !== "defaultVariants") {
        visit(node.initializer, name ? `${scope}.${name}` : scope);
      }
      return;
    }
    if (ts.isShorthandPropertyAssignment(node)) {
      visit(node.name, `${scope}.${node.name.text}`);
      return;
    }
    if (ts.isPropertyAccessExpression(node)) {
      visit(node.expression, scope);
      return;
    }
    if (ts.isElementAccessExpression(node)) {
      visit(node.expression, scope);
      if (node.argumentExpression) visit(node.argumentExpression, scope);
      return;
    }
    if (ts.isCaseClause(node)) {
      for (const statement of node.statements) visit(statement, scope);
      return;
    }
    if (
      ts.isBinaryExpression(node) &&
      [
        ts.SyntaxKind.EqualsEqualsEqualsToken,
        ts.SyntaxKind.ExclamationEqualsEqualsToken,
        ts.SyntaxKind.EqualsEqualsToken,
        ts.SyntaxKind.ExclamationEqualsToken,
      ].includes(node.operatorToken.kind)
    ) {
      if (!ts.isStringLiteral(node.left) && !ts.isNoSubstitutionTemplateLiteral(node.left))
        visit(node.left, scope);
      if (!ts.isStringLiteral(node.right) && !ts.isNoSubstitutionTemplateLiteral(node.right))
        visit(node.right, scope);
      return;
    }
    if (
      (ts.isArrowFunction(node) ||
        ts.isFunctionExpression(node) ||
        ts.isFunctionDeclaration(node) ||
        ts.isMethodDeclaration(node)) &&
      node.body
    ) {
      visit(node.body, scope);
      return;
    }
    if (ts.isVariableDeclaration(node)) {
      if (node.initializer) visit(node.initializer, scope);
      return;
    }
    ts.forEachChild(node, (child) => visit(child, scope));
  };

  for (const [index, root] of topRoots.entries()) {
    if (ts.isCallExpression(root)) {
      const name = callName(root.expression) ?? "call";
      const owner = root.parent;
      const tvName =
        ts.isVariableDeclaration(owner) && ts.isIdentifier(owner.name) ? owner.name.text : "inline";
      const scope = ROOT_TV_CALLS.has(name) ? `tv:${tvName}` : `call:${name}:${index}`;
      for (const argument of root.arguments) visit(argument, scope);
    } else if (ts.isPropertyAssignment(root)) {
      visit(root.initializer, `property:${propertyName(root.name) ?? "class"}:${index}`);
    } else if (ts.isJsxAttribute(root)) {
      if (root.initializer) visit(root.initializer, `jsx:${root.name.getText(file)}:${index}`);
    } else if (ts.isVariableDeclaration(root) && root.initializer) {
      visit(root.initializer, `variable:${root.name.getText(file)}:${index}`);
    }
  }
  return [...groups].map(([scope, values]) => ({ scope, tokens: values }));
};

/** Collect class attributes and bound class expressions from a Vue template. */
export const templateClassTokens = (source: string) => {
  const start = source.indexOf("<template");
  const end = source.lastIndexOf("</template>");
  if (start < 0 || end <= start) return [];
  const template = source.slice(start, end);
  const out: string[] = [];

  for (const match of template.matchAll(/(?:^|\s)class\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) {
    out.push(...tokens(match[1] ?? match[2] ?? ""));
  }
  for (const match of template.matchAll(/(?::class|v-bind:class)\s*=\s*"([^"]*)"/g)) {
    const expression = ts.createSourceFile(
      "class.ts",
      `const value = (${match[1]});`,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    );
    const visit = (node: ts.Node) => {
      if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
        out.push(...tokens(node.text));
      } else if (ts.isTemplateExpression(node)) {
        out.push(...tokens(node.head.text));
        for (const span of node.templateSpans) out.push(...tokens(span.literal.text));
      }
      if (!ts.isTypeNode(node)) ts.forEachChild(node, visit);
    };
    visit(expression);
  }
  return out;
};

/** Collect classes from both the script and template of an SFC. */
export const vueClassTokens = (source: string) => {
  const out = templateClassTokens(source);
  for (const match of source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)) {
    out.push(...recipeClassTokens(match[1] ?? "", "component.ts"));
  }
  return out;
};

export const vueClassTokenGroups = (source: string) =>
  [...source.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].flatMap((match) =>
    recipeClassTokenGroups(match[1] ?? "", "component.ts"),
  );

export const diffRecipeTokens = (upstream: string[], local: string[]) => {
  const counts = new Map<string, number>();
  for (const raw of local) {
    const value = normalizeRecipeToken(raw);
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  const missing: string[] = [];
  for (const raw of upstream) {
    const value = normalizeRecipeToken(raw);
    const left = counts.get(value) ?? 0;
    if (left > 0) counts.set(value, left - 1);
    else missing.push(value);
  }

  const extra = [...counts.entries()].flatMap(([value, count]) => Array<string>(count).fill(value));
  return { missing: [...new Set(missing)], extra: [...new Set(extra)] };
};

export const diffRecipeTokenScopes = (upstream: RecipeTokenGroup[], local: RecipeTokenGroup[]) => {
  const merge = (groups: RecipeTokenGroup[]) => {
    const scoped = new Map<string, Set<string>>();
    for (const group of groups) {
      if (!group.scope.startsWith("tv")) continue;
      const values = scoped.get(group.scope) ?? new Set<string>();
      for (const token of group.tokens) values.add(normalizeRecipeToken(token));
      scoped.set(group.scope, values);
    }
    return scoped;
  };
  const upstreamScopes = merge(upstream);
  const localScopes = merge(local);
  const missing: string[] = [];
  const extra: string[] = [];
  for (const [scope, values] of upstreamScopes) {
    const localValues = localScopes.get(scope);
    if (!localValues) continue;
    for (const value of values) {
      if (!localValues.has(value)) missing.push(`${scope}: ${value}`);
    }
  }
  for (const [scope, values] of localScopes) {
    const upstreamValues = upstreamScopes.get(scope);
    if (!upstreamValues) continue;
    for (const value of values) {
      if (!upstreamValues.has(value)) extra.push(`${scope}: ${value}`);
    }
  }
  return { missing, extra };
};

export const recipeAuditExitCode = (check: boolean, missingCount: number) =>
  check && missingCount > 0 ? 1 : 0;
