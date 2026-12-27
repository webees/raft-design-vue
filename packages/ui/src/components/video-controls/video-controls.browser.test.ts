import { mount, type VueWrapper } from "@vue/test-utils";
import { userEvent } from "vitest/browser";
import { afterEach, describe, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";

import "../../styles.css";
import { tabKey } from "../../test/browser-engine";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "../dropdown-menu/index";
import { frameMomentTime, useVideoPlayback, type VideoPlayback } from "./use-video-playback";
import { useVideoControlsMenuFocus } from "./use-video-controls-menu-focus";
import { useVideoTime } from "./use-video-time";
import { VideoControls, VideoControlsButton, VideoControlsRow } from "./index";

const mounted: VueWrapper[] = [];

afterEach(() => {
  while (mounted.length) mounted.pop()?.unmount();
  document.body.replaceChildren();
});

const frames = async (count = 3) => {
  for (let index = 0; index < count; index += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
};

const BarMenu = defineComponent({
  props: {
    label: { type: String, required: true },
  },
  setup(props) {
    const focus = useVideoControlsMenuFocus();
    return () =>
      h("div", [
        h("textarea", { "aria-label": "Comment", "data-testid": "composer" }),
        h(
          VideoControls,
          { "aria-label": "Video controls" },
          {
            default: () =>
              h(
                VideoControlsRow,
                {},
                {
                  default: () =>
                    h(
                      DropdownMenu,
                      { modal: false },
                      {
                        default: () => [
                          h(
                            DropdownMenuTrigger,
                            {
                              ...focus.triggerProps,
                              asChild: true,
                              "data-testid": "trigger",
                            },
                            {
                              default: () =>
                                h(
                                  VideoControlsButton,
                                  { size: "text" },
                                  { default: () => props.label },
                                ),
                            },
                          ),
                          h(
                            DropdownMenuContent,
                            { side: "top", finalFocus: focus.finalFocus },
                            {
                              default: () => [
                                h(DropdownMenuItem, {}, { default: () => "Copy time" }),
                                h(DropdownMenuItem, {}, { default: () => "Copy link" }),
                              ],
                            },
                          ),
                        ],
                      },
                    ),
                },
              ),
          },
        ),
      ]);
  },
});

function renderBarMenu(label: string) {
  const wrapper = mount(BarMenu, { attachTo: document.body, props: { label } });
  mounted.push(wrapper);
  const composer = document.querySelector<HTMLTextAreaElement>('[data-testid="composer"]')!;
  const trigger = () => document.querySelector<HTMLElement>('[data-testid="trigger"]')!;
  return { composer, trigger };
}

const menu = () => document.querySelector('[role="menu"]');

describe("VideoControlsButton in Chromium", () => {
  it("keeps focus on pointer press while remaining keyboard operable", async () => {
    const pressed = vi.fn();
    const clicked = vi.fn();
    const Harness = defineComponent({
      setup() {
        return () =>
          h("div", [
            h("input", { "data-testid": "composer", "aria-label": "Comment" }),
            h(
              VideoControlsButton,
              {
                "aria-label": "Play",
                "data-testid": "play",
                onMousedown: pressed,
                onClick: clicked,
              },
              { default: () => "Play" },
            ),
          ]);
      },
    });
    const wrapper = mount(Harness, { attachTo: document.body });
    mounted.push(wrapper);
    const composer = document.querySelector<HTMLInputElement>('[data-testid="composer"]')!;
    const play = document.querySelector<HTMLButtonElement>('[data-testid="play"]')!;

    await userEvent.click(composer);
    await userEvent.click(play);
    expect(pressed).toHaveBeenCalledTimes(1);
    expect(clicked).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(composer);

    await userEvent.keyboard(tabKey);
    expect(document.activeElement).toBe(play);
    await userEvent.keyboard("{Enter}");
    expect(clicked).toHaveBeenCalledTimes(2);
    expect(document.activeElement).toBe(play);
  });
});

describe.each(["1×", "0:42.567"])("the %s video menu", (label) => {
  it("returns pointer-opened focus to the composer when the same button closes it", async () => {
    const { composer, trigger } = renderBarMenu(label);
    await userEvent.click(composer);
    expect(document.activeElement).toBe(composer);

    await userEvent.click(trigger());
    await vi.waitFor(() => expect(menu()).not.toBeNull());

    await userEvent.click(trigger());
    await vi.waitFor(() => expect(menu()).toBeNull());
    await frames();

    expect(document.activeElement).toBe(composer);
  });

  it("returns pointer-opened focus to the composer when Escape closes it", async () => {
    const { composer, trigger } = renderBarMenu(label);
    await userEvent.click(composer);
    await userEvent.click(trigger());
    await vi.waitFor(() => expect(menu()).not.toBeNull());

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(menu()).toBeNull());
    await frames();

    expect(document.activeElement).toBe(composer);
  });

  it("returns keyboard-opened focus to its button", async () => {
    const { trigger } = renderBarMenu(label);
    trigger().focus();
    await userEvent.keyboard("{Enter}");
    await vi.waitFor(() => expect(menu()).not.toBeNull());

    await userEvent.keyboard("{Escape}");
    await vi.waitFor(() => expect(menu()).toBeNull());
    await frames();

    expect(document.activeElement).toBe(trigger());
  });
});

const FPS = 25;
const EDGE = 26 / FPS;
const CLOCK = EDGE - 0.003;

type FrameCallback = (now: number, metadata: { mediaTime: number }) => void;

type FakeVideo = {
  time: number;
  writes: number[];
  callbacks: FrameCallback[];
};

function fakeVideo(video: HTMLVideoElement): FakeVideo {
  const fake: FakeVideo = { time: CLOCK, writes: [], callbacks: [] };
  Object.defineProperty(video, "currentTime", {
    configurable: true,
    get: () => fake.time,
    set: (value: number) => {
      fake.writes.push(value);
    },
  });
  Object.defineProperty(video, "duration", { configurable: true, get: () => 10 });
  Object.defineProperty(video, "requestVideoFrameCallback", {
    configurable: true,
    value: (callback: FrameCallback) => fake.callbacks.push(callback),
  });
  Object.defineProperty(video, "cancelVideoFrameCallback", {
    configurable: true,
    value: () => {},
  });
  return fake;
}

function present(fake: FakeVideo, mediaTime: number) {
  const callbacks = fake.callbacks.splice(0);
  for (const callback of callbacks) callback(performance.now(), { mediaTime });
}

async function setupPlayer() {
  let playback!: VideoPlayback;
  let fake!: FakeVideo;
  const Player = defineComponent({
    setup() {
      const value = useVideoPlayback({ frameRate: FPS });
      playback = value;
      const time = useVideoTime(value);
      const setVideo = (node: unknown) => {
        if (node instanceof HTMLVideoElement && !fake) fake = fakeVideo(node);
        value.ref(node);
      };
      return () =>
        h("div", [h("video", { ref: setVideo, muted: true }), h("output", time.value.toFixed(3))]);
    },
  });
  const wrapper = mount(Player, { attachTo: document.body });
  mounted.push(wrapper);
  await nextTick();
  return { wrapper, playback, fake };
}

describe("VideoControls presented-frame timing in Chromium", () => {
  it("steps from the frame on screen, not the fractional clock edge", async () => {
    const { playback, fake } = await setupPlayer();
    present(fake, EDGE);
    await nextTick();

    playback.stepFrame(1);

    expect(fake.writes.at(-1)).toBeCloseTo(27.5 / FPS);
  });

  it("shows and reports the frame on screen while paused", async () => {
    const { wrapper, playback, fake } = await setupPlayer();
    present(fake, EDGE);
    await nextTick();

    expect(frameMomentTime(playback.getCurrentTime(), FPS)).toBe(1.06);
    expect(wrapper.get("output").text()).toBe("1.040");
  });

  it("shows the media duration once the video ends", async () => {
    const { wrapper, playback, fake } = await setupPlayer();
    const video = playback.element!;
    fake.time = 10;
    Object.defineProperty(video, "ended", { configurable: true, get: () => true });
    present(fake, 9.96);
    video.dispatchEvent(new Event("ended"));
    await nextTick();

    expect(wrapper.get("output").text()).toBe("10.000");
    expect(frameMomentTime(playback.getCurrentTime(), FPS)).toBe(9.98);
  });

  it("falls back to the clock while a seek is in flight", async () => {
    const { playback, fake } = await setupPlayer();
    present(fake, EDGE);
    await nextTick();
    fake.time = 2.02;
    fake.writes.length = 0;
    playback.element!.dispatchEvent(new Event("seeking"));
    await nextTick();

    expect(frameMomentTime(playback.getCurrentTime(), FPS)).toBe(2.02);
  });
});
