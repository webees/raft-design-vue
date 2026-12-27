import { mount, type VueWrapper } from "@vue/test-utils";
import { defineComponent, h } from "vue";
import { afterEach, describe, expect, it } from "vitest";

import "../../styles.css";
import * as OriginBandParts from "./parts";

const mounted: VueWrapper[] = [];

function renderBand() {
  const host = document.createElement("div");
  host.style.width = "300px";
  document.body.append(host);
  const wrapper = mount(
    defineComponent({
      name: "OriginBandBrowserHost",
      setup() {
        return () =>
          h("div", { class: "w-[300px] overflow-hidden rounded-container bg-layer-card" }, [
            h(
              OriginBandParts.OriginBand,
              { "data-testid": "band" },
              {
                default: () => [
                  h(OriginBandParts.OriginBandSource, null, {
                    default: () => [
                      h("span", { class: "size-5 shrink-0 rounded-sticker" }),
                      h(
                        OriginBandParts.OriginBandName,
                        { "data-testid": "name" },
                        {
                          default: () =>
                            "Acme Corp · Lumen Labs · Northwind Research · Contoso Systems",
                        },
                      ),
                    ],
                  }),
                  h(
                    OriginBandParts.OriginBandRelation,
                    { "data-testid": "relation" },
                    { default: () => "External" },
                  ),
                ],
              },
            ),
          ]);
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

describe("OriginBand in a browser", () => {
  it("keeps the relation whole and truncates the source name before it", () => {
    const host = renderBand();
    const band = host.querySelector<HTMLElement>("[data-testid=band]")!;
    const name = host.querySelector<HTMLElement>("[data-testid=name]")!;
    const relation = host.querySelector<HTMLElement>("[data-testid=relation]")!;
    const bandRect = band.getBoundingClientRect();
    const nameRect = name.getBoundingClientRect();
    const relationRect = relation.getBoundingClientRect();
    expect(bandRect.height).toBe(28);
    expect(name.scrollWidth).toBeGreaterThan(name.clientWidth);
    expect(relation.scrollWidth).toBeLessThanOrEqual(relation.clientWidth);
    expect(relationRect.right).toBe(bandRect.right - 16);
    expect(nameRect.right).toBeLessThanOrEqual(relationRect.left);
  });
});
