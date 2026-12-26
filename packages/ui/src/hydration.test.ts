import { afterEach, expect, it, vi } from "vitest";
import { createSSRApp, defineComponent, nextTick, ref } from "vue";
import { renderToString } from "vue/server-renderer";

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./components/dialog";
import { Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerTitle } from "./components/drawer";
import { Tabs, TabsList, TabsPanel, TabsTab } from "./components/tabs";
import { helperText } from "./lib/helper-text";

function createTabsApp() {
  return defineComponent({
    components: { Tabs, TabsList, TabsPanel, TabsTab },
    setup: () => ({ value: ref("overview") }),
    template: `
      <Tabs v-model="value" aria-label="Sections">
        <TabsList>
          <TabsTab value="overview">Overview</TabsTab>
          <TabsTab value="activity">Activity</TabsTab>
        </TabsList>
        <TabsPanel value="overview">Overview panel</TabsPanel>
        <TabsPanel value="activity">Activity panel</TabsPanel>
      </Tabs>
    `,
  });
}

async function hydrate(component: ReturnType<typeof defineComponent>) {
  const serverHtml = await renderToString(createSSRApp(component));
  const host = document.createElement("div");
  host.innerHTML = serverHtml;
  document.body.append(host);

  const warnings: unknown[][] = [];
  const errorSpy = vi.spyOn(console, "error").mockImplementation((...args) => warnings.push(args));
  const warnSpy = vi.spyOn(console, "warn").mockImplementation((...args) => warnings.push(args));
  const app = createSSRApp(component);
  app.mount(host);
  await nextTick();

  errorSpy.mockRestore();
  warnSpy.mockRestore();
  return { app, host, warnings };
}

afterEach(() => {
  document.body.innerHTML = "";
});

it("hydrates a controlled tabs tree without warnings", async () => {
  const { app, host, warnings } = await hydrate(createTabsApp());

  expect(host.textContent).toContain("Overview panel");
  expect(warnings).toEqual([]);
  app.unmount();
});

it.each([
  {
    name: "dialog",
    label: "Dialog",
    title: "Hydrated dialog",
    component: defineComponent({
      components: {
        Dialog,
        DialogBody,
        DialogContent,
        DialogDescription,
        DialogHeader,
        DialogTitle,
      },
      setup: () => ({
        description: helperText("Visible to everyone invited", {
          why: "audience",
          about: "dialog",
        }),
      }),
      template: `
        <Dialog :open="true">
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Hydrated dialog</DialogTitle>
              <DialogDescription><component :is="description" /></DialogDescription>
            </DialogHeader>
            <DialogBody>Dialog body</DialogBody>
          </DialogContent>
        </Dialog>
      `,
    }),
  },
  {
    name: "drawer",
    label: "Drawer",
    title: "Hydrated drawer",
    component: defineComponent({
      components: { Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerTitle },
      template: `
        <Drawer :open="true">
          <DrawerContent>
            <DrawerHeader><DrawerTitle>Hydrated drawer</DrawerTitle></DrawerHeader>
            <DrawerBody>Drawer body</DrawerBody>
          </DrawerContent>
        </Drawer>
      `,
    }),
  },
])("hydrates an open $name portal after mount without warnings", async ({ title, component }) => {
  const { app, host, warnings } = await hydrate(component);

  expect(host.textContent).not.toContain(title);
  expect(document.body.textContent).toContain(title);
  expect(warnings).toEqual([]);
  app.unmount();
});
