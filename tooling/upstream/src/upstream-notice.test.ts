import { describe, expect, it } from "bun:test";

import { noticeCommit, withNoticeCommit } from "./upstream-notice";

const notice = (commit: string) =>
  `# NOTICE\n\nUpstream: https://github.com/botiverse/raft-design (MIT), commit\n\`${commit}\`.\n`;

describe("upstream NOTICE synchronization", () => {
  it("reads the full commit and replaces only that line", () => {
    const before = `# NOTICE\n\nOther reference: ${"a".repeat(40)}\n`;
    const source = `${before}\n${notice("b".repeat(40))}`;
    expect(noticeCommit(source)).toBe("b".repeat(40));
    const updated = withNoticeCommit(source, "c".repeat(40));
    expect(noticeCommit(updated)).toBe("c".repeat(40));
    expect(updated).toContain(`Other reference: ${"a".repeat(40)}`);
  });

  it("keeps an already-current notice byte-for-byte", () => {
    const source = notice("d".repeat(40));
    expect(withNoticeCommit(source, "d".repeat(40))).toBe(source);
  });

  it("rejects missing notice lines and invalid commit values", () => {
    expect(noticeCommit("# NOTICE\n")).toBeNull();
    expect(() => withNoticeCommit("# NOTICE\n", "a".repeat(40))).toThrow(
      "has no upstream commit line",
    );
    expect(() => withNoticeCommit(notice("a".repeat(40)), "not-a-commit")).toThrow(
      "Expected a full upstream commit SHA",
    );
  });
});
