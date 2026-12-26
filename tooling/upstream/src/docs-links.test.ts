import { describe, expect, it } from "bun:test";
import { docsLinksExitCode } from "./docs-links";

describe("docs-links check policy", () => {
  it("fails a check when generated link rewrites are pending", () => {
    expect(docsLinksExitCode(true, 1, 0)).toBe(1);
  });

  it("fails any mode when broken links remain", () => {
    expect(docsLinksExitCode(false, 0, 1)).toBe(1);
  });

  it("returns a successful status only when the operation is complete and links resolve", () => {
    expect(docsLinksExitCode(true, 0, 0)).toBe(0);
    expect(docsLinksExitCode(false, 2, 0)).toBe(0);
  });
});
