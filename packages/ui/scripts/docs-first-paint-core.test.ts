import {
  assertDocsEntryBudget,
  discoverDocsEntryAssets,
  sumAssetBytes,
  summarize,
} from "./docs-first-paint-core.mjs";

describe("docs first-paint budget helpers", () => {
  it("discovers sorted, unique JavaScript and CSS entry assets", () => {
    const html = [
      '<script src="/static/z.js"></script>',
      '<link href="/static/a.css" rel="stylesheet">',
      '<script src="/static/z.js"></script>',
    ].join("");

    expect(discoverDocsEntryAssets(html)).toEqual(["/static/a.css", "/static/z.js"]);
  });

  it("rejects HTML without both entry asset kinds", () => {
    expect(() => discoverDocsEntryAssets('<script src="/static/app.js"></script>')).toThrow(
      "no entry stylesheet",
    );
    expect(() => discoverDocsEntryAssets('<link href="/static/app.css">')).toThrow(
      "no entry JavaScript asset",
    );
  });

  it("sums raw and gzip bytes and enforces the budget at the boundary", () => {
    const totals = sumAssetBytes([
      { rawBytes: 100, gzipBytes: 40 },
      { rawBytes: 50, gzipBytes: 10 },
    ]);

    expect(totals).toEqual({ rawBytes: 150, gzipBytes: 50 });
    expect(() => assertDocsEntryBudget(totals, 50)).not.toThrow();
    expect(() => assertDocsEntryBudget(totals, 49)).toThrow("over 49 B");
  });

  it("rejects invalid budgets and missing timing samples", () => {
    expect(() => assertDocsEntryBudget({ rawBytes: 0, gzipBytes: 0 }, -1)).toThrow(
      "Invalid docs entry gzip budget",
    );
    expect(() => summarize([], "first paint")).toThrow("No finite samples");
  });

  it("keeps percentile calculations deterministic", () => {
    expect(summarize([10, 20, 30, 40, 50], "first paint")).toEqual({
      p50: 30,
      p95: 50,
      max: 50,
    });
  });
});
