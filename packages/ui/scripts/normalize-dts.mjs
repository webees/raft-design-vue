import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const DIST = fileURLToPath(new URL("../dist/", import.meta.url));
const REPLACEMENTS = [
  ['import("vue").GlobalComponents', "Record<string, any>"],
  ['import("vue").GlobalDirectives', "Record<string, any>"],
];
const VUE_TYPE_ARITY = new Map([
  ["ComponentPublicInstance", 14],
  ["CustomRefFactory", 1],
  ["DefineComponent", 19],
  ["Plugin", 1],
  ["ShallowRef", 1],
]);

async function collectDeclarations(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = await Promise.all(
    entries.map(async (entry) => {
      const path = join(directory, entry.name);
      if (entry.isDirectory()) return collectDeclarations(path);
      return entry.name.endsWith(".d.ts") ? [path] : [];
    }),
  );
  return files.flat();
}

let changed = 0;

function normalizeVueTypeArity(file, source) {
  let output = source;
  for (;;) {
    const sourceFile = ts.createSourceFile(
      file,
      output,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TS,
    );
    let edit;
    const visit = (node) => {
      if (edit) return;
      const name =
        ts.isImportTypeNode(node) && node.qualifier
          ? node.qualifier.getText(sourceFile)
          : ts.isTypeReferenceNode(node)
            ? node.typeName.getText(sourceFile)
            : "";
      if (
        name.endsWith("CreateComponentPublicInstanceWithMixins") &&
        node.typeArguments?.length >= 10
      ) {
        const argumentsForInstance = [0, 1, 2, 3, 4, 7, 8, 9, 10].map((index) =>
          node.typeArguments[index].getText(sourceFile),
        );
        edit = {
          start: node.getStart(sourceFile),
          end: node.getEnd(),
          replacement: `import("vue").ComponentPublicInstance<${argumentsForInstance.join(", ")}>`,
        };
        return;
      }
      const limit = VUE_TYPE_ARITY.get(name.split(".").at(-1));
      if (limit !== undefined && node.typeArguments && node.typeArguments.length > limit) {
        edit = {
          start: node.typeArguments[limit - 1].getEnd(),
          end: node.typeArguments.at(-1).getEnd(),
        };
        return;
      }
      ts.forEachChild(node, visit);
    };
    visit(sourceFile);
    if (!edit) return output;
    output = output.slice(0, edit.start) + (edit.replacement ?? "") + output.slice(edit.end);
  }
}

for (const file of await collectDeclarations(DIST)) {
  const source = await readFile(file, "utf8");
  let output = normalizeVueTypeArity(file, source);

  for (const [from, to] of REPLACEMENTS) {
    output = output.replaceAll(from, to);
  }

  if (output !== source) {
    await writeFile(file, output);
    changed += 1;
  }
}

console.log(`normalized ${changed} declaration file(s)`);
