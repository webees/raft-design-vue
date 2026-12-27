export const stripComments = (source: string) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");

const listeners = (source: string) =>
  new Set([
    ...[...source.matchAll(/addEventListener\(\s*["'`]([\w:-]+)["'`]/g)].map((m) => m[1]!),
    ...[...source.matchAll(/@([\w-]+)(?:\.[\w-]+)?\s*=/g)].map((m) => m[1]!),
  ]);

const keys = (source: string) =>
  new Set([
    ...[
      ...source.matchAll(
        /["'`](Arrow\w+|Enter|Escape|Tab|Home|End|PageUp|PageDown|Space|Backspace|Delete)["'`]/g,
      ),
    ].map((m) => m[1]!),
    ...[...source.matchAll(/@keydown\.([\w-]+)/g)].map((m) => {
      const name = m[1]!.toLowerCase();
      return name === "up"
        ? "ArrowUp"
        : name === "down"
          ? "ArrowDown"
          : name === "left"
            ? "ArrowLeft"
            : name === "right"
              ? "ArrowRight"
              : name[0]!.toUpperCase() + name.slice(1);
    }),
  ]);

const count = (source: string, pattern: RegExp) => [...source.matchAll(pattern)].length;

export const behaviorMarkers = (source: string) => ({
  listeners: listeners(source),
  keys: keys(source),
  timers: count(source, /\b(?:[\w$]+\.)?(?:setTimeout|setInterval)\s*\(/g),
  raf: count(source, /\b(?:[\w$]+\.)?requestAnimationFrame\s*\(/g),
  observers: count(
    source,
    /\bnew\s+(?:[\w$]+\.)?(?:Resize|Mutation|Intersection)Observer\w*\s*\(/g,
  ),
  pointer: count(
    source,
    /\bon(?:Pointer|Touch|Mouse|Wheel)\w*\b|addEventListener\(\s*["'`](?:pointer|touch|mouse|wheel)/g,
  ),
  document: count(source, /\b(?:ownerDocument|document|doc)\./g),
  window: count(source, /\bwindow\.|\bownerWindow\s*\(|\bdefaultView\b/g),
});

export const behaviorDiffExitCode = (check: boolean, findings: number) =>
  check && findings > 0 ? 1 : 0;
