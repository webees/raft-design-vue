import { playwright } from "@vitest/browser-playwright";
import tailwindcss from "@tailwindcss/postcss";
import vue from "@vitejs/plugin-vue";
import AutoImport from "unplugin-auto-import/vite";
import { defineConfig } from "vitest/config";

import { autoImportOptions } from "./auto-imports.preset.ts";

const channel = process.env.PLAYWRIGHT_CHANNEL;
const browsers = ["chromium", "firefox", "webkit"] as const;
const requestedBrowser = process.env.PLAYWRIGHT_BROWSER ?? "chromium";
if (!browsers.includes(requestedBrowser as (typeof browsers)[number])) {
  throw new Error(
    `Unsupported PLAYWRIGHT_BROWSER "${requestedBrowser}"; use chromium, firefox, or webkit.`,
  );
}
const browser = requestedBrowser as (typeof browsers)[number];
if (channel && browser !== "chromium") {
  throw new Error('PLAYWRIGHT_CHANNEL can only be combined with PLAYWRIGHT_BROWSER="chromium".');
}

export default defineConfig({
  define: { __RAFT_BROWSER__: JSON.stringify(browser) },
  plugins: [vue(), AutoImport(autoImportOptions("src/auto-imports.d.ts"))],
  css: {
    postcss: {
      plugins: [tailwindcss()],
    },
  },
  test: {
    include: ["src/**/*.browser.test.ts"],
    css: true,
    browser: {
      enabled: true,
      headless: true,
      provider: playwright(channel ? { launchOptions: { channel } } : undefined),
      instances: [{ browser }],
      screenshotFailures: false,
    },
  },
});
