// @vitest-environment node
import { expect, it } from "vitest";
import { createSSRApp, defineComponent, h, type Component, type VNode } from "vue";
import { renderToString, type SSRContext } from "vue/server-renderer";

import { Badge } from "./components/badge";
import { Button } from "./components/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "./components/card";
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./components/dialog";
import { Drawer, DrawerBody, DrawerContent, DrawerHeader, DrawerTitle } from "./components/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./components/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "./components/popover";
import { ScrollArea } from "./components/scroll-area";
import {
  Select,
  SelectContent,
  SelectIcon,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "./components/select";
import { Separator } from "./components/separator";
import { Tabs, TabsList, TabsPanel, TabsTab } from "./components/tabs";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./components/tooltip";

function app(root: () => VNode) {
  return createSSRApp(defineComponent({ setup: () => root }));
}

async function render(root: () => VNode) {
  const context: SSRContext = {};
  const html = await renderToString(app(root), context);
  return { html, context };
}

const layout = defineComponent({
  components: {
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    ScrollArea,
    Separator,
  },
  template: `
    <Card>
      <CardHeader>
        <CardTitle>Release</CardTitle>
        <CardDescription>Ready for review</CardDescription>
      </CardHeader>
      <CardContent>
        <ScrollArea aria-label="Notes">Notes</ScrollArea>
        <Separator />
      </CardContent>
      <CardFooter>
        <Badge>Stable</Badge>
        <Button>Continue</Button>
      </CardFooter>
    </Card>
  `,
});

it("renders layout primitives without browser globals", async () => {
  const { html } = await render(() => h(layout));

  expect(html).toContain("Release");
  expect(html).toContain("Continue");
  expect(html).toContain("data-slot");
});

it("renders controlled tabs on the server", async () => {
  const tabs = defineComponent({
    components: { Tabs, TabsList, TabsPanel, TabsTab },
    setup: () => ({ value: "overview" }),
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
  const { html } = await render(() => h(tabs));

  expect(html).toContain('role="tablist"');
  expect(html).toContain("Overview panel");
  expect(html).not.toContain("Activity panel");
});

it("renders closed tooltips without browser globals", async () => {
  const { html } = await render(() =>
    h(TooltipProvider, null, {
      default: () =>
        h(Tooltip, null, {
          default: () => [
            h(
              TooltipTrigger,
              { asChild: true },
              { default: () => h(Button, null, { default: () => "Help" }) },
            ),
            h(TooltipContent, null, { default: () => "Details" }),
          ],
        }),
    }),
  );

  expect(html).toContain("Help");
});

it("renders closed selection, menu, and popover triggers on the server", async () => {
  const interactive = defineComponent({
    components: {
      DropdownMenu,
      DropdownMenuContent,
      DropdownMenuItem,
      DropdownMenuTrigger,
      Popover,
      PopoverContent,
      PopoverTrigger,
      Select,
      SelectContent,
      SelectIcon,
      SelectItem,
      SelectItemIndicator,
      SelectItemText,
      SelectList,
      SelectTrigger,
      SelectValue,
    },
    template: `
      <div>
        <Select default-value="balanced">
          <SelectTrigger aria-label="Model">
            <SelectValue placeholder="Choose" />
            <SelectIcon />
          </SelectTrigger>
          <SelectContent>
            <SelectList>
              <SelectItem value="balanced">
                <SelectItemText>Balanced</SelectItemText>
                <SelectItemIndicator />
              </SelectItem>
            </SelectList>
          </SelectContent>
        </Select>
        <DropdownMenu>
          <DropdownMenuTrigger>Open menu</DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem>One</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Popover>
          <PopoverTrigger>Open popover</PopoverTrigger>
          <PopoverContent>Popover body</PopoverContent>
        </Popover>
      </div>
    `,
  });
  const { html } = await render(() => h(interactive));

  expect(html).toContain('role="combobox"');
  expect(html).toContain("Open menu");
  expect(html).toContain("Open popover");
});

it.each([
  ["dialog", Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogBody],
  ["drawer", Drawer, DrawerContent, DrawerHeader, DrawerTitle, null, DrawerBody],
] as const)(
  "accepts an open %s without accessing browser globals on the server",
  async (_name, Root, Content, Header, Title, Description, Body) => {
    const { html } = await render(() =>
      h(
        Root as Component,
        { defaultOpen: true },
        {
          default: () =>
            h(Content as Component, null, {
              default: () => [
                h(Header as Component, null, {
                  default: () => [
                    h(Title as Component, null, { default: () => "Server title" }),
                    Description
                      ? h(Description as Component, null, { default: () => "Server description" })
                      : null,
                  ],
                }),
                h(Body as Component, null, { default: () => "Server body" }),
              ],
            }),
        },
      ),
    );

    expect(html).not.toContain("Server title");
    expect(html).not.toContain("Server body");
  },
);
