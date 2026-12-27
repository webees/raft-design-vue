import { readFile, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";
import { chromium } from "playwright";
import {
  assertDocsEntryBudget,
  discoverDocsEntryAssets,
  DOCS_ENTRY_GZIP_BUDGET,
  sumAssetBytes,
  summarize as summarizeValues,
} from "./docs-first-paint-core.mjs";

const repoRoot = resolve(import.meta.dirname, "../../..");
const distDir = resolve(repoRoot, "apps/docs/dist");
const htmlPath = resolve(distDir, "index.html");
const outputArg = process.argv.slice(2).find((argument) => argument.startsWith("--output="));
const outputPath = outputArg ? resolve(repoRoot, outputArg.slice("--output=".length)) : undefined;
const entryBudgets = {
  gzipBytes: DOCS_ENTRY_GZIP_BUDGET,
};
const sampleCount = 3;
const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
};

const html = await readFile(htmlPath, "utf8");
const entryAssets = discoverDocsEntryAssets(html);
const assets = await Promise.all(
  entryAssets.map(async (asset) => {
    const content = await readFile(resolve(distDir, `.${asset}`));
    return {
      path: asset,
      rawBytes: content.byteLength,
      gzipBytes: gzipSync(content).byteLength,
    };
  }),
);
const totals = sumAssetBytes(assets);
assertDocsEntryBudget(totals, entryBudgets.gzipBytes);

const server = Bun.serve({
  hostname: "localhost",
  port: 0,
  fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/index.html") {
      return new Response(html, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    const filePath = resolve(distDir, `.${url.pathname}`);
    if (!filePath.startsWith(`${distDir}${sep}`)) {
      return new Response("Not found", { status: 404 });
    }
    return new Response(Bun.file(filePath), {
      headers: {
        "content-type": mimeTypes[extname(filePath)] ?? "application/octet-stream",
      },
    });
  },
});
const browser = await chromium.launch({ headless: true });
const browserVersion = await browser.version();
const samples = [];
try {
  for (let sample = 0; sample < sampleCount; sample += 1) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 1,
      locale: "en-US",
      colorScheme: "light",
      reducedMotion: "reduce",
    });
    await context.addInitScript(() => {
      globalThis.__raftLargestContentfulPaint = 0;
      try {
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            globalThis.__raftLargestContentfulPaint = entry.startTime;
          }
        }).observe({ type: "largest-contentful-paint", buffered: true });
      } catch {}
    });
    const page = await context.newPage();
    const startedAt = performance.now();
    await page.goto(`http://localhost:${server.port}/`, {
      waitUntil: "networkidle",
    });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
    });
    const wallMs = performance.now() - startedAt;
    const measured = await page.evaluate(() => {
      const navigation = performance.getEntriesByType("navigation")[0];
      const paints = Object.fromEntries(
        performance.getEntriesByType("paint").map((entry) => [entry.name, entry.startTime]),
      );
      const resources = performance.getEntriesByType("resource");
      return {
        timeToFirstByteMs: navigation.responseStart,
        domContentLoadedMs: navigation.domContentLoadedEventEnd,
        loadMs: navigation.loadEventEnd,
        firstPaintMs: paints["first-paint"],
        firstContentfulPaintMs: paints["first-contentful-paint"],
        largestContentfulPaintMs: globalThis.__raftLargestContentfulPaint,
        resourceCount: resources.length,
        transferBytes: resources.reduce((sum, entry) => sum + (entry.transferSize ?? 0), 0),
        decodedBytes: resources.reduce((sum, entry) => sum + (entry.decodedBodySize ?? 0), 0),
      };
    });
    samples.push({ sample: sample + 1, wallMs, ...measured });
    await context.close();
  }
} finally {
  await browser.close();
  server.stop(true);
}

const summarize = (key) => {
  const values = samples.map((sample) => sample[key]).filter(Number.isFinite);
  return summarizeValues(values, key);
};
const report = {
  schemaVersion: 1,
  kind: "raft-docs-first-paint",
  recordedAt: new Date().toISOString(),
  command:
    "bun run --cwd packages/ui measure:docs-first-paint -- --output=docs/evidence/performance/2026-12-27-docs-first-paint.json",
  environment: {
    bun: Bun.version,
    platform: process.platform,
    architecture: process.arch,
    browser: browserVersion,
    viewport: "1440x900",
    deviceScaleFactor: 1,
    locale: "en-US",
    colorScheme: "light",
    reducedMotion: "reduce",
    transport: "localhost HTTP without compression",
  },
  entry: {
    assets,
    ...totals,
    budgets: entryBudgets,
  },
  samples,
  summary: {
    wallMs: summarize("wallMs"),
    timeToFirstByteMs: summarize("timeToFirstByteMs"),
    domContentLoadedMs: summarize("domContentLoadedMs"),
    loadMs: summarize("loadMs"),
    firstPaintMs: summarize("firstPaintMs"),
    firstContentfulPaintMs: summarize("firstContentfulPaintMs"),
    largestContentfulPaintMs: summarize("largestContentfulPaintMs"),
  },
};

if (outputPath) {
  await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
}
console.log(
  `Docs first paint: FCP p50 ${report.summary.firstContentfulPaintMs.p50.toFixed(1)} ms, LCP p50 ${report.summary.largestContentfulPaintMs.p50.toFixed(1)} ms; entry ${(report.entry.rawBytes / 1000).toFixed(1)} kB raw / ${(report.entry.gzipBytes / 1000).toFixed(1)} kB gzip.`,
);
