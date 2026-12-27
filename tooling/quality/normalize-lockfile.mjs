import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "../..");
const lockPath = resolve(root, "bun.lock");
const config = readFileSync(resolve(root, "bunfig.toml"), "utf8");
const configuredRegistry = /^registry\s*=\s*"([^"]+)"/m.exec(config)?.[1];

if (!configuredRegistry) {
  throw new Error("bunfig.toml must configure install.registry");
}

const legacyMirror = "https://registry.npmmirror.com";
const registry = new URL(configuredRegistry).origin;
const source = readFileSync(lockPath, "utf8");
const normalized = source.replaceAll(legacyMirror, registry);

if (source.includes(legacyMirror) && process.argv.includes("--check")) {
  console.error(`bun.lock contains URLs from ${legacyMirror}; run this script without --check.`);
  process.exit(1);
}

if (normalized !== source) {
  writeFileSync(lockPath, normalized);
  console.log(`Normalized bun.lock package URLs to ${registry}.`);
}
