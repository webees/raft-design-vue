import { mount } from "@vue/test-utils";
import { afterEach, describe, expect, it } from "vitest";
import { PaneDropOverlay, paneDropArea, paneDropZone } from "./index";

afterEach(() => {
  document.body.innerHTML = "";
});

const RECT = { left: 100, top: 50, width: 400, height: 200 };

describe("paneDropZone", () => {
  it("is the nearest edge within 25% of the pane, else the middle", () => {
    expect(paneDropZone(RECT, 120, 150)).toBe("left");
    expect(paneDropZone(RECT, 480, 150)).toBe("right");
    expect(paneDropZone(RECT, 300, 60)).toBe("top");
    expect(paneDropZone(RECT, 300, 240)).toBe("bottom");
    expect(paneDropZone(RECT, 300, 150)).toBe("center");
    expect(paneDropZone(RECT, 199, 150)).toBe("left");
    expect(paneDropZone(RECT, 201, 150)).toBe("center");
    expect(paneDropZone(RECT, 300, 51)).toBe("top");
  });
});

describe("paneDropArea", () => {
  it("is the half of the pane at an edge, the whole pane in the middle", () => {
    expect(paneDropArea(RECT, "left")).toEqual({ left: 100, top: 50, width: 200, height: 200 });
    expect(paneDropArea(RECT, "right")).toEqual({ left: 300, top: 50, width: 200, height: 200 });
    expect(paneDropArea(RECT, "top")).toEqual({ left: 100, top: 50, width: 400, height: 100 });
    expect(paneDropArea(RECT, "bottom")).toEqual({ left: 100, top: 150, width: 400, height: 100 });
    expect(paneDropArea(RECT, "center")).toEqual(RECT);
  });
});

describe("PaneDropOverlay", () => {
  const overlay = () => document.querySelector<HTMLElement>("[data-slot=pane-drop-overlay]");

  it("shades the zone's area with the drop place and says its words, hidden from AT", () => {
    const wrapper = mount(PaneDropOverlay, {
      props: { rect: RECT, zone: "right", portal: false },
    });
    const root = wrapper.element as HTMLElement;
    expect(root.getAttribute("aria-hidden")).toBe("true");
    expect(root.dataset.zone).toBe("right");
    expect(root.style.left).toBe("300px");
    expect(root.style.width).toBe("200px");
    expect(root.querySelector("[data-slot=drop-placeholder]")).not.toBeNull();
    expect(root.textContent).toBe("Split right");
  });

  it("says the caller's words in place of the zone's, and takes translations", () => {
    const custom = mount(PaneDropOverlay, {
      props: { rect: RECT, zone: "right", label: "Split right of the conversation", portal: false },
    });
    expect(custom.text()).toBe("Split right of the conversation");
    const translated = mount(PaneDropOverlay, {
      props: { rect: RECT, zone: "center", messages: { center: "放进这一格" }, portal: false },
    });
    expect(translated.text()).toBe("放进这一格");
  });

  it("renders in document.body by default, fixed above the page", () => {
    const wrapper = mount(PaneDropOverlay, { props: { rect: RECT, zone: "top" } });
    expect(wrapper.element.parentElement).not.toBe(document.body);
    const root = overlay();
    expect(root?.parentElement).toBe(document.body);
    expect(root?.className).toContain("fixed");
  });
});
