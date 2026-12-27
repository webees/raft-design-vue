import assert from "node:assert/strict";
import { createSSRApp, defineComponent, h } from "vue";
import { renderToString } from "vue/server-renderer";

const raft = await import("../dist/index.js");
const {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  helperText,
} = raft;

assert.equal(typeof window, "undefined", "SSR consumer must run without window");
assert.equal(typeof document, "undefined", "SSR consumer must run without document");
assert.ok(Object.keys(raft).length > 1_000, "root entry should expose the full public surface");

async function render(root: ReturnType<typeof defineComponent>) {
  const warnings: unknown[][] = [];
  const warn = console.warn;
  const error = console.error;
  console.warn = (...args) => warnings.push(args);
  console.error = (...args) => warnings.push(args);
  try {
    const html = await renderToString(createSSRApp(root));
    assert.deepEqual(warnings, [], "SSR render emitted warnings");
    return html;
  } finally {
    console.warn = warn;
    console.error = error;
  }
}

const layout = await render(
  defineComponent({
    setup: () => () =>
      h(Card, null, {
        default: () => [
          h(CardHeader, null, {
            default: () => h(CardTitle, null, { default: () => "Server release" }),
          }),
          h(CardContent, null, {
            default: () => h(Button, null, { default: () => "Publish" }),
          }),
        ],
      }),
  }),
);
assert.match(layout, /Server release/);
assert.match(layout, /Publish/);

const description = helperText("Visible to invited collaborators", {
  why: "audience",
  about: "dialog",
});

for (const [name, root, content, header, title, body] of [
  ["dialog", Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody],
  ["drawer", Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerBody],
] as const) {
  const html = await render(
    defineComponent({
      setup: () => () =>
        h(
          root,
          { defaultOpen: true },
          {
            default: () =>
              h(content, null, {
                default: () => [
                  h(header, null, {
                    default: () => [
                      h(title, null, { default: () => `${name} server title` }),
                      name === "dialog"
                        ? h(DialogDescription, null, { default: () => h(description) })
                        : null,
                    ],
                  }),
                  h(body, null, { default: () => `${name} server body` }),
                ],
              }),
          },
        ),
    }),
  );
  assert.match(html, /<!--/);
  assert.doesNotMatch(html, new RegExp(`${name} server`));
}

const tooltip = await render(
  defineComponent({
    setup: () => () =>
      h(TooltipProvider, null, {
        default: () =>
          h(Tooltip, null, {
            default: () => [
              h(
                TooltipTrigger,
                { asChild: true },
                {
                  default: () => h(Button, null, { default: () => "Help" }),
                },
              ),
              h(TooltipContent, null, { default: () => "Details" }),
            ],
          }),
      }),
  }),
);
assert.match(tooltip, /Help/);

console.log("SSR consumer: built root entry renders without browser globals");
