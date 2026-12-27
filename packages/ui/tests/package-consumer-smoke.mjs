import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";

const expected = JSON.parse(
  readFileSync(new URL("./expected-values.json", import.meta.url), "utf8"),
);
const cssPath = fileURLToPath(import.meta.resolve("@webees/raft-design-vue/styles.css"));

assert.ok(existsSync(cssPath), "published styles.css must resolve");
assert.ok(statSync(cssPath).size > 20_000, "published styles.css must not be empty");

const { JSDOM } = await import("jsdom");
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  pretendToBeVisual: true,
  url: "http://localhost/",
});
for (const name of [
  "window",
  "document",
  "navigator",
  "Node",
  "Element",
  "HTMLElement",
  "SVGElement",
  "Event",
  "CustomEvent",
  "KeyboardEvent",
  "MouseEvent",
  "MutationObserver",
  "getComputedStyle",
  "requestAnimationFrame",
  "cancelAnimationFrame",
]) {
  const value = dom.window[name];
  if (value === undefined) continue;
  try {
    Object.defineProperty(globalThis, name, {
      configurable: true,
      value,
      writable: true,
    });
  } catch {
    globalThis[name] = value;
  }
}
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};

const vue = await import("vue");
const { renderToString } = await import("vue/server-renderer");
const root = await import("@webees/raft-design-vue");
const wip = await import("@webees/raft-design-vue/wip");

for (const name of expected.root) {
  assert.ok(name in root, `missing runtime root export: ${name}`);
}
for (const name of expected.wip) {
  assert.ok(name in wip, `missing runtime /wip export: ${name}`);
}

assert.equal(typeof root.helperText, "function");
assert.equal(typeof root.isHelperText, "function");
assert.equal(typeof root.readOverflowEdge, "function");
assert.equal(typeof root.useOverflowEdges, "function");
assert.equal(typeof root.usePortalContainer, "function");
assert.equal(typeof root.useOverlayPortalNode, "function");
assert.equal(typeof root.usePortalWindow, "function");
assert.ok(root.HelperTextContent);
assert.ok(root.PortalContainerProvider);
assert.ok(root.Button);

const helper = root.helperText("Label", {
  why: "consequence",
  about: "the field",
});
assert.equal(root.isHelperText(helper), true);

const appDefinition = vue.defineComponent({
  setup() {
    return () => vue.h(root.Button, { variant: "primary" }, { default: () => "Continue" });
  },
});
const serverMarkup = await renderToString(vue.createSSRApp(appDefinition));
assert.match(serverMarkup, /Continue/);

const host = document.createElement("div");
host.innerHTML = serverMarkup;
document.body.append(host);
const warnings = [];
let hydratedMarkup = "";
const originalWarn = console.warn;
const originalError = console.error;
console.warn = (...args) => warnings.push(args);
console.error = (...args) => warnings.push(args);
try {
  const app = vue.createSSRApp(appDefinition);
  app.mount(host);
  await vue.nextTick();
  hydratedMarkup = host.innerHTML;
  app.unmount();
} finally {
  console.warn = originalWarn;
  console.error = originalError;
}
assert.deepEqual(warnings, [], `hydration produced warnings: ${JSON.stringify(warnings)}`);
assert.match(hydratedMarkup, /Continue/);

console.log(
  `Package consumer: ${expected.root.length} root and ${expected.wip.length} /wip runtime exports, CSS, SSR, and hydration passed.`,
);
