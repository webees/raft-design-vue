export const DOCS_ENTRY_GZIP_BUDGET = 1_300_000;

export function discoverDocsEntryAssets(html) {
  const assets = [...html.matchAll(/(?:src|href)="(\/static\/[^"]+\.(?:js|css))"/g)]
    .map((match) => match[1])
    .filter((asset, index, all) => all.indexOf(asset) === index)
    .sort();
  if (!assets.some((asset) => asset.endsWith(".js"))) {
    throw new Error("Docs HTML has no entry JavaScript asset");
  }
  if (!assets.some((asset) => asset.endsWith(".css"))) {
    throw new Error("Docs HTML has no entry stylesheet");
  }
  return assets;
}

export function sumAssetBytes(assets) {
  return assets.reduce(
    (sum, asset) => ({
      rawBytes: sum.rawBytes + asset.rawBytes,
      gzipBytes: sum.gzipBytes + asset.gzipBytes,
    }),
    { rawBytes: 0, gzipBytes: 0 },
  );
}

export function assertDocsEntryBudget(totals, budget = DOCS_ENTRY_GZIP_BUDGET) {
  if (!Number.isSafeInteger(budget) || budget < 0) {
    throw new TypeError(`Invalid docs entry gzip budget: ${budget}`);
  }
  if (totals.gzipBytes > budget) {
    throw new Error(`Docs entry JS+CSS is ${totals.gzipBytes} B gzip, over ${budget} B`);
  }
}

export function summarize(values, label) {
  if (values.length === 0 || !values.every(Number.isFinite)) {
    throw new Error(`No finite samples recorded for ${label}`);
  }
  const sorted = [...values].sort((left, right) => left - right);
  const percentile = (fraction) => {
    const index = Math.min(sorted.length - 1, Math.ceil(sorted.length * fraction) - 1);
    return sorted[Math.max(0, index)];
  };
  return {
    p50: percentile(0.5),
    p95: percentile(0.95),
    max: sorted.at(-1),
  };
}
