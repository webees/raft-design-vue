/** Browser-safe development checks for libraries that may run without Babel/Define. */
export function isProduction(): boolean {
  return typeof process !== "undefined" && process.env?.NODE_ENV === "production";
}

export function isTestEnvironment(): boolean {
  return (
    typeof process !== "undefined" &&
    (process.env?.NODE_ENV === "test" || process.env?.VITEST !== undefined)
  );
}
