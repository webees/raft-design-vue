declare const __RAFT_BROWSER__: "chromium" | "firefox" | "webkit";

type BrowserEngine = "chromium" | "firefox" | "webkit";

const browserEngine: BrowserEngine =
  typeof __RAFT_BROWSER__ === "undefined" ? "chromium" : __RAFT_BROWSER__;
export const isChromium = browserEngine === "chromium";
const isWebKit = browserEngine === "webkit";

/** macOS WebKit skips buttons on Tab unless full keyboard access is active. */
export const tabKey = isWebKit ? "{Alt>}{Tab}{/Alt}" : "{Tab}";
