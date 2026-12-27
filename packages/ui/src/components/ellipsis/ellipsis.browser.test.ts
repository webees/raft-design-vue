import { defineComponent, h, type VNodeChild } from "vue";
import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import TooltipProvider from "../tooltip/TooltipProvider.vue";
import Ellipsis from "./Ellipsis.vue";
import EllipsisToggle from "./EllipsisToggle.vue";

const mounted: VueWrapper[] = [];

function mountEllipsis(
  name: string,
  width: number,
  options: {
    text: string;
    tooltip?: boolean | string | VNodeChild;
    expandOnClick?: boolean;
    after?: boolean;
    content?: () => VNodeChild;
    onExpandedChange?: (expanded: boolean) => void;
  },
) {
  const host = document.createElement("div");
  host.style.width = `${width}px`;
  document.body.append(host);
  const wrapper = mount(
    defineComponent({
      name,
      setup() {
        return () =>
          h(TooltipProvider, null, {
            default: () =>
              h(
                Ellipsis,
                {
                  tooltip: options.tooltip ?? false,
                  expandOnClick: options.expandOnClick,
                  onExpandedChange: options.onExpandedChange,
                },
                {
                  default: () => options.content?.() ?? options.text,
                  ...(options.after
                    ? { after: () => h(EllipsisToggle, null, { default: () => "More" }) }
                    : {}),
                },
              ),
          });
      },
    }),
    { attachTo: host },
  );
  mounted.push(wrapper);
  return { host, wrapper };
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("Ellipsis in a browser", () => {
  it("expands on click only after real layout reports truncation", async () => {
    const changes: boolean[] = [];
    const { host } = mountEllipsis("ExpandingEllipsis", 90, {
      text: "A deliberately long sentence that cannot fit in one line",
      expandOnClick: true,
      onExpandedChange: (expanded) => changes.push(expanded),
    });
    const text = host.querySelector<HTMLElement>("[data-slot=ellipsis-text]")!;
    await vi.waitFor(() => expect(text.hasAttribute("data-truncated")).toBe(true));
    expect(text.getAttribute("role")).toBe("button");
    expect(text.getAttribute("aria-expanded")).toBe("false");

    await userEvent.click(text);

    expect(text.hasAttribute("data-truncated")).toBe(false);
    expect(text.getAttribute("aria-expanded")).toBe("true");
    expect(changes).toEqual([true]);
  });

  it("connects the after action to the text and updates it as width changes", async () => {
    const { host } = mountEllipsis("TruncatedWithAfter", 90, {
      text: "Another sentence that is much wider than the available box",
      after: true,
    });
    const text = host.querySelector<HTMLElement>("[data-slot=ellipsis-text]")!;
    const after = host.querySelector<HTMLElement>("[data-slot=ellipsis-after]")!;
    const toggle = host.querySelector<HTMLButtonElement>("[data-slot=text-link]")!;
    await vi.waitFor(() => expect(text.hasAttribute("data-truncated")).toBe(true));
    expect(toggle.getAttribute("aria-controls")).toBe(text.id);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(text.getAttribute("role")).toBeNull();
    expect(after.hasAttribute("data-hidden")).toBe(false);

    await userEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(after.hasAttribute("data-hidden")).toBe(false);
    expect(after.hasAttribute("inert")).toBe(false);

    host.style.width = "700px";
    await userEvent.click(toggle);
    await vi.waitFor(() => expect(text.hasAttribute("data-truncated")).toBe(false));
    expect(after.hasAttribute("data-hidden")).toBe(true);
    expect(after.hasAttribute("inert")).toBe(true);
  });

  it("keeps cut text non-interactive when its content contains a link", async () => {
    const { host } = mountEllipsis("LinkedEllipsis", 110, {
      text: "A linked sentence that is too long to fit in one line",
      content: () => [
        "A linked ",
        h("a", { href: "#spec" }, "sentence"),
        " that is too long to fit in one line",
      ],
      tooltip: false,
      expandOnClick: true,
    });
    const text = host.querySelector<HTMLElement>("[data-slot=ellipsis-text]")!;
    await vi.waitFor(() => expect(text.hasAttribute("data-truncated")).toBe(true));
    expect(text.getAttribute("role")).toBeNull();
    expect(text.getAttribute("tabindex")).toBeNull();
    await userEvent.click(text);
    expect(text.hasAttribute("data-truncated")).toBe(true);
  });

  it("shows the configured tooltip for a truncated value", async () => {
    const { host } = mountEllipsis("TooltipEllipsis", 80, {
      text: "Tooltip target text that is too long to fit",
      tooltip: "Complete tooltip text",
    });
    const text = host.querySelector<HTMLElement>("[data-slot=ellipsis-text]")!;
    await vi.waitFor(() => expect(text.hasAttribute("data-truncated")).toBe(true));

    await userEvent.hover(text);

    await vi.waitFor(() => {
      const tooltip = document.body.querySelector<HTMLElement>("[role=tooltip]");
      expect(tooltip?.textContent).toContain("Complete tooltip text");
    });
  });

  it("renders a rich tooltip node instead of stringifying it", async () => {
    const { host } = mountEllipsis("RichTooltipEllipsis", 80, {
      text: "Rich tooltip target text that is too long to fit",
      tooltip: h("strong", "Rich tooltip"),
    });
    const text = host.querySelector<HTMLElement>("[data-slot=ellipsis-text]")!;
    await vi.waitFor(() => expect(text.hasAttribute("data-truncated")).toBe(true));
    await userEvent.hover(text);
    await vi.waitFor(() => {
      expect(document.body.querySelector("[data-slot=tooltip-content] strong")?.textContent).toBe(
        "Rich tooltip",
      );
    });
  });

  it("keeps the tooltip closed while the after action is hovered", async () => {
    const { host } = mountEllipsis("AfterTooltipEllipsis", 90, {
      text: "A sentence with an after action that does not show the tooltip",
      tooltip: "Whole sentence",
      after: true,
    });
    const text = host.querySelector<HTMLElement>("[data-slot=ellipsis-text]")!;
    const toggle = host.querySelector<HTMLElement>("[data-slot=text-link]")!;
    await vi.waitFor(() => expect(text.hasAttribute("data-truncated")).toBe(true));

    await userEvent.hover(toggle);
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(document.body.querySelector("[role=tooltip]")).toBeNull();

    await userEvent.hover(text);
    await vi.waitFor(() => {
      expect(document.body.querySelector("[role=tooltip]")?.textContent).toContain(
        "Whole sentence",
      );
    });
  });

  it("does not read default tooltip text twice and re-measures before opening", async () => {
    const { host } = mountEllipsis("DefaultTooltipEllipsis", 400, {
      text: "Default tooltip text that must be re-measured before opening",
      tooltip: true,
    });
    const text = host.querySelector<HTMLElement>("[data-slot=ellipsis-text]")!;
    await vi.waitFor(() => expect(text.hasAttribute("data-truncated")).toBe(false));

    host.style.width = "80px";
    await userEvent.hover(text);

    await vi.waitFor(() => {
      const tooltip = document.body.querySelector<HTMLElement>("[role=tooltip]");
      expect(tooltip?.textContent).toContain(
        "Default tooltip text that must be re-measured before opening",
      );
    });
    expect(text.hasAttribute("aria-describedby")).toBe(false);
  });

  it("keeps the tooltip closed for short text and on touch devices", async () => {
    const short = mountEllipsis("ShortEllipsis", 400, {
      text: "Short",
      tooltip: "Not needed",
    });
    const shortText = short.host.querySelector<HTMLElement>("[data-slot=ellipsis-text]")!;
    await vi.waitFor(() => expect(shortText.hasAttribute("data-truncated")).toBe(false));
    await userEvent.hover(shortText);
    await new Promise((resolve) => setTimeout(resolve, 800));
    expect(document.body.querySelector("[role=tooltip]")).toBeNull();

    const originalMatchMedia = window.matchMedia.bind(window);
    const matchMedia = vi.spyOn(window, "matchMedia").mockImplementation((query) => {
      if (query === "(hover: none), (pointer: coarse)") return { matches: true } as MediaQueryList;
      return originalMatchMedia(query);
    });
    try {
      const touch = mountEllipsis("TouchEllipsis", 80, {
        text: "Touch target text that is too long to fit",
        tooltip: "Must stay hidden",
      });
      const touchText = touch.host.querySelector<HTMLElement>("[data-slot=ellipsis-text]")!;
      await vi.waitFor(() => expect(touchText.hasAttribute("data-truncated")).toBe(true));
      await userEvent.hover(touchText);
      await new Promise((resolve) => setTimeout(resolve, 800));
      expect(document.body.querySelector("[role=tooltip]")).toBeNull();
    } finally {
      matchMedia.mockRestore();
    }
  });
});
