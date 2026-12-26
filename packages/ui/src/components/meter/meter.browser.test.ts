import { mount, type VueWrapper } from "@vue/test-utils";
import { afterEach, describe, expect, it, vi } from "vitest";

import "../../styles.css";
import Meter from "./Meter.vue";
import { MeterIndicator, MeterTrack } from "./parts";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

function renderMeter(used: number, warnAt?: number) {
  const reference = document.createElement("div");
  reference.innerHTML = `
    <span data-token="info"></span>
    <span data-token="warning"></span>
    <span data-token="fill-medium"></span>
  `;
  for (const element of reference.querySelectorAll<HTMLElement>("[data-token]")) {
    element.style.backgroundColor = `var(--${element.dataset.token})`;
  }
  document.body.append(reference);

  mounted.push(
    mount(Meter, {
      attachTo: document.body,
      props: { used, warnAt, valueText: `${used}% used`, "aria-label": "Usage" },
      slots: {
        default: () => [
          h(
            MeterTrack,
            { "data-testid": "track" },
            {
              default: () => h(MeterIndicator, { "data-testid": "indicator" }),
            },
          ),
        ],
      },
    }),
  );
  const indicator = document.querySelector<HTMLElement>('[data-testid="indicator"]')!;
  const track = document.querySelector<HTMLElement>('[data-testid="track"]')!;
  const token = (name: string) =>
    getComputedStyle(document.querySelector<HTMLElement>(`[data-token="${name}"]`)!)
      .backgroundColor;
  return {
    share: () => indicator.getBoundingClientRect().width / track.getBoundingClientRect().width,
    indicatorColor: () => getComputedStyle(indicator).backgroundColor,
    trackColor: () => getComputedStyle(track).backgroundColor,
    token,
  };
}

describe("Meter rendering in a browser", () => {
  it("fills the track in the info token before the warning threshold", async () => {
    const meter = renderMeter(62);
    await vi.waitFor(() => expect(meter.share()).toBeCloseTo(0.62, 2));
    expect(meter.indicatorColor()).toBe(meter.token("info"));
    expect(meter.trackColor()).toBe(meter.token("fill-medium"));
  });

  it("switches to warning at warnAt and stays warning when full", async () => {
    const high = renderMeter(88);
    await vi.waitFor(() => expect(high.share()).toBeCloseTo(0.88, 2));
    expect(high.indicatorColor()).toBe(high.token("warning"));
    mounted.pop()?.unmount();

    const full = renderMeter(100);
    await vi.waitFor(() => expect(full.share()).toBeCloseTo(1, 2));
    expect(full.indicatorColor()).toBe(full.token("warning"));
  });

  it("honors a custom warning threshold and renders zero usage as an empty track", async () => {
    const custom = renderMeter(50, 0.5);
    await vi.waitFor(() => expect(custom.indicatorColor()).toBe(custom.token("warning")));
    mounted.pop()?.unmount();

    const empty = renderMeter(0);
    await vi.waitFor(() => expect(empty.share()).toBe(0));
    expect(empty.indicatorColor()).toBe(empty.token("info"));
  });
});
