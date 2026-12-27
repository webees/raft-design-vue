import ts from "typescript";

const TYPE_FLAGS =
  ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias | ts.SymbolFlags.Class | ts.SymbolFlags.Enum;

const exportSpecifiers = (symbol) =>
  symbol.declarations?.filter((declaration) => ts.isExportSpecifier(declaration)) ?? [];

const isExplicitTypeExport = (symbol) =>
  symbol.declarations?.some(
    (declaration) =>
      ts.isExportSpecifier(declaration) &&
      (declaration.isTypeOnly ||
        (ts.isExportDeclaration(declaration.parent.parent) &&
          declaration.parent.parent.isTypeOnly)),
  );

const isExplicitValueExport = (symbol) =>
  exportSpecifiers(symbol).some(
    (declaration) =>
      !declaration.isTypeOnly &&
      !(ts.isExportDeclaration(declaration.parent.parent) && declaration.parent.parent.isTypeOnly),
  );

export function collectModuleExports(files) {
  const result = new Map();
  if (files.length === 0) return result;

  const program = ts.createProgram({
    rootNames: files,
    options: {
      allowJs: true,
      jsx: ts.JsxEmit.Preserve,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      noLib: true,
      skipLibCheck: true,
      target: ts.ScriptTarget.ESNext,
    },
  });
  const checker = program.getTypeChecker();

  for (const file of files) {
    const sourceFile = program.getSourceFile(file);
    if (!sourceFile) throw new Error(`Unable to read source file ${file}.`);
    const syntaxErrors = program.getSyntacticDiagnostics(sourceFile);
    if (syntaxErrors.length) {
      const message = syntaxErrors
        .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, "\n"))
        .join("\n");
      throw new Error(`Unable to parse ${file}:\n${message}`);
    }
    const moduleSymbol = sourceFile && checker.getSymbolAtLocation(sourceFile);
    if (!moduleSymbol) throw new Error(`Unable to read the module symbol for ${file}.`);

    const types = new Set();
    const values = new Set();
    for (const exported of checker.getExportsOfModule(moduleSymbol)) {
      let symbol = exported;
      const seen = new Set();
      while (symbol.flags & ts.SymbolFlags.Alias && !seen.has(symbol)) {
        seen.add(symbol);
        const target = checker.getAliasedSymbol(symbol);
        if (!target || target === symbol) break;
        symbol = target;
      }
      const explicitType = isExplicitTypeExport(exported);
      if (explicitType || symbol.flags & TYPE_FLAGS) types.add(exported.name);
      if (
        !explicitType &&
        (symbol.flags & ts.SymbolFlags.Value ||
          (symbol.flags === ts.SymbolFlags.Unknown && isExplicitValueExport(exported)))
      ) {
        values.add(exported.name);
      }
    }
    result.set(file, { types: [...types].sort(), values: [...values].sort() });
  }

  return result;
}

export function collectExportedTypes(files) {
  return [
    ...new Set([...collectModuleExports(files).values()].flatMap((entry) => entry.types)),
  ].sort();
}
