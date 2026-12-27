export const DOCS_ENTRY_GZIP_BUDGET: number;

export interface AssetBytes {
  rawBytes: number;
  gzipBytes: number;
}

export interface SampleSummary {
  p50: number;
  p95: number;
  max: number;
}

export function discoverDocsEntryAssets(html: string): string[];
export function sumAssetBytes(assets: readonly AssetBytes[]): AssetBytes;
export function assertDocsEntryBudget(totals: AssetBytes, budget?: number): void;
export function summarize(values: readonly number[], label: string): SampleSummary;
