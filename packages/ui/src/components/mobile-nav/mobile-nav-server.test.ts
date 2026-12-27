import { mount } from "@vue/test-utils";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Fragment, h, nextTick, reactive } from "vue";

import { MobileNavLabel } from "./parts";
import MobileNavRoot from "./MobileNavRoot.vue";
import MobileNavServerItem from "./MobileNavServerItem.vue";
import MobileNavServerPopover from "./MobileNavServerPopover.vue";
import MobileNavServerPopoverContent from "./MobileNavServerPopoverContent.vue";
import MobileNavServerPopoverDestinations from "./MobileNavServerPopoverDestinations.vue";
import MobileNavServerPopoverList from "./MobileNavServerPopoverList.vue";
import { MobileNavServerPopoverDestination as Destination } from "./mobile-nav-server-parts";

const wrappers: Array<{ unmount(): void }> = [];
let scrollToDescriptor: PropertyDescriptor | undefined;

beforeEach(() => {
  scrollToDescriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "scrollTo");
  Object.defineProperty(HTMLElement.prototype, "scrollTo", {
    configurable: true,
    value: vi.fn(),
    writable: true,
  });
});

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = "";
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (scrollToDescriptor) {
    Object.defineProperty(HTMLElement.prototype, "scrollTo", scrollToDescriptor);
  } else {
    delete (HTMLElement.prototype as { scrollTo?: unknown }).scrollTo;
  }
});

function pointer(
  target: Element,
  type: "pointerdown" | "pointerup" | "pointermove",
  init: { x?: number; y?: number; pointerType?: string } = {},
) {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.assign(event, {
    button: 0,
    clientX: init.x ?? 10,
    clientY: init.y ?? 10,
    pointerType: init.pointerType ?? "touch",
  });
  target.dispatchEvent(event);
}

function press(target: Element, pointerType = "touch") {
  pointer(target, "pointerdown", { pointerType });
  pointer(target, "pointerup", { pointerType });
  target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

const menu = () =>
  document.querySelector<HTMLElement>("[data-slot=mobile-nav-server-popover-content]");
const trigger = () => document.querySelector<HTMLElement>("[data-slot=mobile-nav-server-item]")!;

async function settle() {
  if (vi.isFakeTimers()) {
    await vi.advanceTimersByTimeAsync(0);
  } else {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
  for (let index = 0; index < 5; index++) await nextTick();
}

function mountServer(defaultOpen = false) {
  const state = reactive({ open: defaultOpen });
  const wrapper = mount(
    defineComponent({
      components: {
        MobileNavLabel,
        MobileNavRoot,
        MobileNavServerItem,
        MobileNavServerPopover,
        MobileNavServerPopoverContent,
        MobileNavServerPopoverList,
      },
      setup: () => ({ state }),
      template: `
        <MobileNavRoot aria-label="Primary">
          <MobileNavServerPopover v-model:open="state.open">
            <MobileNavServerItem aria-label="Raft HQ">
              <MobileNavLabel>Raft HQ</MobileNavLabel>
            </MobileNavServerItem>
            <MobileNavServerPopoverContent aria-label="Servers">
              <MobileNavServerPopoverList>
                <button type="button" aria-current="true" data-testid="current">
                  Current
                </button>
                <button type="button" data-testid="other">Other</button>
              </MobileNavServerPopoverList>
            </MobileNavServerPopoverContent>
          </MobileNavServerPopover>
        </MobileNavRoot>
      `,
    }),
    { attachTo: document.body },
  );
  wrappers.push(wrapper);
  return { state, wrapper };
}

describe("MobileNavServerPopover", () => {
  it("honors defaultOpen", async () => {
    const { wrapper } = mountServer(true);
    await nextTick();
    expect(menu()).not.toBeNull();
    expect(trigger().getAttribute("aria-expanded")).toBe("true");
    wrapper.unmount();
  });

  it("a press opens and closes; a hold opens and its lift click leaves it open", async () => {
    const { wrapper } = mountServer();
    press(trigger());
    await settle();
    expect(menu()).not.toBeNull();
    press(trigger());
    await settle();
    expect(menu()).toBeNull();

    vi.useFakeTimers();
    pointer(trigger(), "pointerdown");
    await vi.advanceTimersByTimeAsync(499);
    expect(menu()).toBeNull();
    await vi.advanceTimersByTimeAsync(1);
    await settle();
    expect(menu()).not.toBeNull();
    pointer(trigger(), "pointerup");
    trigger().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await settle();
    expect(menu()).not.toBeNull();

    press(trigger());
    await settle();
    expect(menu()).toBeNull();
    wrapper.unmount();
  });

  it("touch opening focuses the popover, keyboard opening focuses the current row", async () => {
    const { wrapper } = mountServer();
    press(trigger());
    await settle();
    expect(document.activeElement).toBe(menu());

    press(trigger());
    await settle();
    trigger().focus();
    trigger().dispatchEvent(
      new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }),
    );
    trigger().dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
    await settle();
    expect(document.activeElement).toBe(document.querySelector("[data-testid=current]"));
    wrapper.unmount();
  });

  it("ignores a hold that moves past the drag tolerance", async () => {
    vi.useFakeTimers();
    const { wrapper } = mountServer();
    pointer(trigger(), "pointerdown");
    pointer(trigger(), "pointermove", { y: 30 });
    await vi.advanceTimersByTimeAsync(800);
    expect(menu()).toBeNull();
    wrapper.unmount();
  });
});

describe("MobileNavServerPopoverDestinations", () => {
  function mountDestinations(labels: string[], grouped = false) {
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            MobileNavServerPopoverDestinations,
            { "aria-label": "Raft HQ" },
            {
              default: () =>
                grouped
                  ? [
                      h(Destination, { key: labels[0] }, { default: () => labels[0] }),
                      h(Fragment, [
                        " ",
                        ...labels
                          .slice(1)
                          .map((label) => h(Destination, { key: label }, { default: () => label })),
                      ]),
                    ]
                  : labels.map((label) => h(Destination, { key: label }, { default: () => label })),
            },
          ),
      }),
    );
    wrappers.push(wrapper);
    return wrapper;
  }

  it("keeps four destinations in one row", () => {
    const wrapper = mountDestinations(["Members", "Computers", "Apps", "Settings"], true);
    expect(wrapper.find("[role=group]").attributes("data-layout")).toBe("row");
  });

  it("counts a fragment's destinations and ignores its text nodes for a grid", () => {
    const wrapper = mountDestinations(
      ["Artifacts", "Members", "Computers", "Apps", "Settings"],
      true,
    );
    expect(wrapper.find("[role=group]").attributes("data-layout")).toBe("grid");
  });
});

describe("MobileNavServerPopoverList", () => {
  it("re-pins and cleans up when openOnCurrent changes", async () => {
    const scrollTo = vi.fn();
    vi.spyOn(HTMLElement.prototype, "scrollTo").mockImplementation(scrollTo);
    let disconnects = 0;
    vi.stubGlobal(
      "ResizeObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {
          disconnects += 1;
        }
      },
    );
    const state = reactive({ pin: true });
    const wrapper = mount(
      defineComponent({
        components: { MobileNavServerPopoverList },
        setup: () => ({ state }),
        template: `
          <MobileNavServerPopoverList :open-on-current="state.pin">
            <button type="button" aria-current="true">Current</button>
          </MobileNavServerPopoverList>
        `,
      }),
    );
    wrappers.push(wrapper);
    await nextTick();
    await nextTick();
    expect(scrollTo).toHaveBeenCalled();
    const list = wrapper.find("[data-slot=mobile-nav-server-popover-list]").element;
    const remove = vi.spyOn(list, "removeEventListener");
    state.pin = false;
    await nextTick();
    await nextTick();
    expect(remove).toHaveBeenCalledWith("pointerdown", expect.any(Function));
    expect(disconnects).toBeGreaterThan(0);
  });
});
