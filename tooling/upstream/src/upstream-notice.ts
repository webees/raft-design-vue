const NOTICE_COMMIT =
  /^Upstream: https:\/\/github\.com\/botiverse\/raft-design \(MIT\), commit\n`([0-9a-f]{40})`\.$/m;

export function noticeCommit(notice: string): string | null {
  return NOTICE_COMMIT.exec(notice)?.[1] ?? null;
}

export function withNoticeCommit(notice: string, commit: string): string {
  if (!/^[0-9a-f]{40}$/.test(commit)) {
    throw new Error(`Expected a full upstream commit SHA, received ${commit || "<empty>"}`);
  }
  if (!NOTICE_COMMIT.test(notice)) {
    throw new Error("packages/ui/NOTICE.md has no upstream commit line");
  }
  return notice.replace(
    NOTICE_COMMIT,
    () => `Upstream: https://github.com/botiverse/raft-design (MIT), commit\n\`${commit}\`.`,
  );
}
