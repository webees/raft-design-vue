import { mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, describe, expect, it } from "vitest";

import "../../styles.css";
import * as CornerTag from "./parts";

const mounted: VueWrapper[] = [];

function renderProfile(name: string) {
  const host = document.createElement("div");
  host.style.width = "300px";
  document.body.append(host);
  const wrapper = mount(
    defineComponent({
      name: "CornerTagBrowserHost",
      setup() {
        return () =>
          h(
            "div",
            {
              "data-testid": "card",
              class: "relative w-[300px] overflow-hidden rounded-container bg-layer-popover",
            },
            [
              h(CornerTag.CornerTag, { "data-testid": "tag" }, { default: () => "Owner" }),
              h("div", { class: "flex items-start gap-3 p-4" }, [
                h("div", { class: "size-[51px] shrink-0" }),
                h("div", { class: "min-w-0 flex-1" }, [
                  h("div", { "data-testid": "line", class: "flex items-center gap-1.5" }, [
                    h(
                      "p",
                      { "data-testid": "name", class: "m-0 truncate text-headline font-bold" },
                      name,
                    ),
                    h(
                      CornerTag.CornerTagSpacer,
                      { "data-testid": "spacer" },
                      { default: () => "Owner" },
                    ),
                  ]),
                ]),
              ]),
            ],
          );
      },
    }),
    { attachTo: host },
  );
  mounted.push(wrapper);
  return host;
}

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

describe("CornerTag in a browser", () => {
  it("sits flush on the card's top-right corner", () => {
    const host = renderProfile("Ada Lovelace");
    const card = host.querySelector<HTMLElement>("[data-testid=card]")!;
    const tag = host.querySelector<HTMLElement>("[data-testid=tag]")!;
    const cardRect = card.getBoundingClientRect();
    const tagRect = tag.getBoundingClientRect();
    const style = getComputedStyle(tag);
    expect(tagRect.top).toBe(cardRect.top);
    expect(tagRect.right).toBe(cardRect.right);
    expect(tagRect.height).toBe(24);
    expect(style.borderBottomLeftRadius).toBe("10px");
    expect(style.borderTopLeftRadius).toBe("0px");
    expect(style.borderBottomRightRadius).toBe("0px");
  });

  it("truncates the name before the tag and keeps the spacer height at zero", () => {
    const host = renderProfile("Bartholomew Featherstonehaugh-Montgomery of the Northern Reaches");
    const name = host.querySelector<HTMLElement>("[data-testid=name]")!;
    const tag = host.querySelector<HTMLElement>("[data-testid=tag]")!;
    const spacer = host.querySelector<HTMLElement>("[data-testid=spacer]")!;
    const line = host.querySelector<HTMLElement>("[data-testid=line]")!;
    expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
    expect(name.getBoundingClientRect().right).toBeLessThanOrEqual(
      tag.getBoundingClientRect().left,
    );
    expect(spacer.getBoundingClientRect().height).toBe(0);
    expect(line.getBoundingClientRect().height).toBe(name.getBoundingClientRect().height);
    expect(spacer.getAttribute("aria-hidden")).toBe("true");
  });
});
