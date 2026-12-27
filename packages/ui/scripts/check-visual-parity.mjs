import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

import { createRsbuild } from "@rsbuild/core";
import { pluginVue } from "@rsbuild/plugin-vue";
import tailwindcss from "@tailwindcss/postcss";
import { PNG } from "pngjs";
import { chromium } from "playwright";
import AutoImport from "unplugin-auto-import/rspack";

import { autoImportOptions } from "../auto-imports.preset.ts";

const root = resolve(import.meta.dirname, "../../..");
const packageRoot = join(root, "packages/ui");
const visualRoot = join(packageRoot, "visual");
const lock = await Bun.file(join(root, "tooling/upstream/upstream.lock.json")).json();
const upstreamRoot = join(root, "tooling/upstream/.work", `raft-design-${lock.commit}`);
const goldensRoot = join(upstreamRoot, "apps/doc/vcase/goldens/web-chromium");
const manifestPath = join(upstreamRoot, "apps/doc/vcase/vcase.manifest.json");
const artifactRoot = join(packageRoot, "node_modules/.cache/raft-visual");
const saveArtifacts = process.env.VISUAL_ARTIFACTS === "1";

try {
  await stat(goldensRoot);
} catch {
  throw new Error(
    `Missing locked upstream visual goldens at ${goldensRoot}. Run \`bun run fetch:upstream\` first.`,
  );
}

const allCases = [
  { id: "ui.alert-dialog.confirm-action", query: "alert-dialog" },
  { id: "ui.avatar.badge-presence", query: "avatar-badge" },
  { id: "ui.avatar.preview", query: "avatar-preview" },
  { id: "ui.banner.action-variants", query: "banner-action" },
  { id: "ui.banner.info", query: "banner-info" },
  { id: "ui.button.preview", query: "button" },
  { id: "ui.button.split-states", query: "button-split" },
  { id: "ui.dialog.footer-note", query: "dialog-footer" },
  { id: "ui.empty-state.default", query: "empty-state" },
  { id: "ui.input.preview", query: "input" },
  { id: "ui.list-row.accordion", query: "list-row-accordion" },
  { id: "ui.list-row.actions", query: "list-row-actions" },
  { id: "ui.list-row.people", query: "list-row-people" },
  { id: "ui.list-row.settings", query: "list-row-settings" },
  { id: "ui.popover.long-list", query: "popover-long-list" },
  { id: "ui.select.fit", query: "select-fit" },
  { id: "ui.switch.states", query: "switch-states" },
  { id: "ui.tabs.placement", query: "tabs-placement" },
  { id: "ui.toast.toast", query: "toast-toast" },
];
const manifest = await Bun.file(manifestPath).json();
const manifestCaseIds = manifest.cases
  .map((item) => item.id)
  .filter((id) => id.startsWith("ui."))
  .sort();
const fixtureCaseIds = allCases.map((item) => item.id).sort();
const missingCases = manifestCaseIds.filter((id) => !fixtureCaseIds.includes(id));
const extraCases = fixtureCaseIds.filter((id) => !manifestCaseIds.includes(id));
if (missingCases.length > 0 || extraCases.length > 0) {
  throw new Error(
    `Visual fixtures do not match the locked manifest. Missing: ${missingCases.join(", ") || "none"}; extra: ${extraCases.join(", ") || "none"}.`,
  );
}
const selectedCases = new Set(
  (process.env.VISUAL_CASES ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean),
);
const cases =
  selectedCases.size === 0 ? allCases : allCases.filter((item) => selectedCases.has(item.id));
const unknownCases = [...selectedCases].filter((id) => !fixtureCaseIds.includes(id));
if (unknownCases.length > 0) {
  throw new Error(`Unknown VISUAL_CASES entries: ${unknownCases.join(", ")}`);
}
const themes = manifest.defaults.theme;
const compact = manifest.defaults.viewport.find((item) => item.name === "compact");
if (!compact || themes.length === 0) {
  throw new Error(
    "The locked visual manifest must define compact viewport and at least one theme.",
  );
}
const viewport = { width: compact.w, height: compact.h };
const scale = compact.density;
const hasTouch = manifest.defaults.pointer.includes("touch");
const channelTolerance = 24;
const maxDiffRatio = 0.005;
const maxBoundsDelta = 2;
const chromiumArgs = [
  "--force-color-profile=srgb",
  "--font-render-hinting=none",
  "--disable-lcd-text",
  "--disable-skia-runtime-opts",
  "--hide-scrollbars",
];
const fontNames = new Set([
  "SpaceGrotesk-Variable.woff2",
  "SpaceMono-Regular.woff2",
  "SpaceMono-Bold.woff2",
]);

const work = await mkdtemp(join(tmpdir(), "raft-visual-"));
const distRoot = join(work, "dist");

function bounds(png) {
  const background = [png.data[0], png.data[1], png.data[2]];
  let left = png.width;
  let top = png.height;
  let right = -1;
  let bottom = -1;
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      const offset = (y * png.width + x) * 4;
      const delta = Math.max(
        Math.abs(png.data[offset] - background[0]),
        Math.abs(png.data[offset + 1] - background[1]),
        Math.abs(png.data[offset + 2] - background[2]),
      );
      if (delta <= 8) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return right < left ? null : { left, top, right, bottom };
}

function compare(actual, expected) {
  if (actual.width !== expected.width || actual.height !== expected.height) {
    throw new Error(
      `dimension mismatch: actual ${actual.width}x${actual.height}, expected ${expected.width}x${expected.height}`,
    );
  }
  let different = 0;
  let totalDelta = 0;
  const diff = new PNG({ width: actual.width, height: actual.height });
  for (let offset = 0; offset < actual.data.length; offset += 4) {
    const delta = Math.max(
      Math.abs(actual.data[offset] - expected.data[offset]),
      Math.abs(actual.data[offset + 1] - expected.data[offset + 1]),
      Math.abs(actual.data[offset + 2] - expected.data[offset + 2]),
    );
    totalDelta += delta;
    if (delta > channelTolerance) different += 1;
    const changed = delta > channelTolerance;
    diff.data[offset] = changed ? 255 : actual.data[offset];
    diff.data[offset + 1] = changed ? 0 : actual.data[offset + 1];
    diff.data[offset + 2] = changed ? 0 : actual.data[offset + 2];
    diff.data[offset + 3] = 255;
  }
  const actualBounds = bounds(actual);
  const expectedBounds = bounds(expected);
  const boundsDelta =
    actualBounds === null || expectedBounds === null
      ? actualBounds === expectedBounds
        ? 0
        : Number.POSITIVE_INFINITY
      : Math.max(
          Math.abs(actualBounds.left - expectedBounds.left),
          Math.abs(actualBounds.top - expectedBounds.top),
          Math.abs(actualBounds.right - expectedBounds.right),
          Math.abs(actualBounds.bottom - expectedBounds.bottom),
        );
  return {
    different,
    ratio: different / (actual.width * actual.height),
    meanDelta: totalDelta / (actual.width * actual.height),
    boundsDelta,
    diff,
  };
}

function contentType(path) {
  if (path.endsWith(".html")) return "text/html; charset=utf-8";
  if (path.endsWith(".js")) return "text/javascript; charset=utf-8";
  if (path.endsWith(".css")) return "text/css; charset=utf-8";
  if (path.endsWith(".woff2")) return "font/woff2";
  if (path.endsWith(".woff")) return "font/woff";
  return "application/octet-stream";
}

const server = Bun.serve({
  port: 0,
  async fetch(request) {
    const pathname = decodeURIComponent(new URL(request.url).pathname);
    let path;
    if (pathname.startsWith("/fonts/")) {
      const name = pathname.slice("/fonts/".length);
      if (!fontNames.has(name)) return new Response("Not found", { status: 404 });
      path = join(upstreamRoot, "design/fonts", name);
    } else {
      const relative = pathname === "/" ? "/index.html" : pathname;
      path = resolve(distRoot, `.${relative}`);
      if (path !== distRoot && !path.startsWith(`${distRoot}/`)) {
        return new Response("Not found", { status: 404 });
      }
    }
    const file = Bun.file(path);
    if (!(await file.exists())) return new Response("Not found", { status: 404 });
    return new Response(file, {
      headers: { "content-type": contentType(path) },
    });
  },
});

const failures = [];
let browser;
try {
  const builder = await createRsbuild({
    cwd: packageRoot,
    rsbuildConfig: {
      plugins: [pluginVue()],
      source: {
        entry: {
          index: join(visualRoot, "src/main.ts"),
        },
      },
      html: {
        template: join(visualRoot, "index.html"),
      },
      output: {
        distPath: { root: distRoot },
        filenameHash: false,
        cleanDistPath: true,
      },
      tools: {
        rspack: {
          plugins: [AutoImport(autoImportOptions(join(work, "auto-imports.d.ts")))],
        },
        postcss: {
          postcssOptions: {
            plugins: [tailwindcss()],
          },
        },
      },
    },
  });
  await builder.build();
  browser = await chromium.launch({ args: chromiumArgs });

  for (const item of cases) {
    for (const theme of themes) {
      const context = await browser.newContext({
        viewport,
        deviceScaleFactor: scale,
        colorScheme: theme,
        reducedMotion: "reduce",
        hasTouch,
      });
      const page = await context.newPage();
      await page.goto(`http://127.0.0.1:${server.port}/?case=${item.query}&theme=${theme}`, {
        waitUntil: "networkidle",
      });
      await page.addStyleTag({
        content: `
          @font-face {
            font-family: "Visual Space Grotesk";
            src: url("http://127.0.0.1:${server.port}/fonts/SpaceGrotesk-Variable.woff2") format("woff2");
            font-style: normal;
            font-weight: 300 700;
            font-display: block;
          }
          @font-face {
            font-family: "Visual Space Mono";
            src: url("http://127.0.0.1:${server.port}/fonts/SpaceMono-Regular.woff2") format("woff2");
            font-style: normal;
            font-weight: 400;
            font-display: block;
          }
          @font-face {
            font-family: "Visual Space Mono";
            src: url("http://127.0.0.1:${server.port}/fonts/SpaceMono-Bold.woff2") format("woff2");
            font-style: normal;
            font-weight: 700;
            font-display: block;
          }
          *, *::before, *::after {
            animation: none !important;
            transition: none !important;
            caret-color: transparent !important;
          }
        `,
      });
      await page.evaluate(async () => {
        await Promise.all([
          document.fonts.load('500 16px "Visual Space Grotesk"'),
          document.fonts.load('400 16px "Visual Space Mono"'),
          document.fonts.load('700 16px "Visual Space Mono"'),
        ]);
        await document.fonts.ready;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      });
      const actualBuffer = await page.screenshot({
        clip: { x: 0, y: 0, ...viewport },
        type: "png",
      });
      const goldenPath = join(goldensRoot, `${item.id}@${theme},compact.png`);
      const expectedBuffer = await readFile(goldenPath);
      const actual = PNG.sync.read(actualBuffer);
      const expected = PNG.sync.read(expectedBuffer);
      const result = compare(actual, expected);
      const failed = result.ratio > maxDiffRatio || result.boundsDelta > maxBoundsDelta;
      console.log(
        `${item.id}@${theme}: ${(result.ratio * 100).toFixed(3)}% pixels over ${channelTolerance}, mean delta ${result.meanDelta.toFixed(3)}, bounds delta ${result.boundsDelta}px${failed ? " — FAIL" : ""}`,
      );
      if (failed || saveArtifacts) {
        await mkdir(artifactRoot, { recursive: true });
        const stem = `${item.id}@${theme}`;
        await writeFile(join(artifactRoot, `${stem}.actual.png`), actualBuffer);
        await writeFile(join(artifactRoot, `${stem}.diff.png`), PNG.sync.write(result.diff));
        if (failed) {
          failures.push(`${stem} (artifacts: ${artifactRoot})`);
        }
      }
      await context.close();
    }
  }
} finally {
  await browser?.close();
  server.stop(true);
  await rm(work, { recursive: true, force: true });
}

if (failures.length) {
  throw new Error(
    `Visual parity failed for ${failures.join(", ")}. Tolerance: channel delta ${channelTolerance}, diff ratio ${maxDiffRatio}, bounds delta ${maxBoundsDelta}px.`,
  );
}

console.log(
  `Visual parity: ${cases.length * themes.length} screenshots matched locked upstream goldens.`,
);
