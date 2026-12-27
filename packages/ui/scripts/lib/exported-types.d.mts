export interface ModuleExports {
  types: string[];
  values: string[];
}

export function collectModuleExports(files: string[]): Map<string, ModuleExports>;
export function collectExportedTypes(files: string[]): string[];
