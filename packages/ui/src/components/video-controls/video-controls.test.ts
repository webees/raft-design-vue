import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { effectScope, nextTick, ref } from "vue";
import {
  canWatchPresentedFrames,
  presentedFrameTime,
  shownTime,
  watchPresentedFrame,
} from "./presented-frame";
import { VideoControls, VideoControlsButton, VideoControlsRow, VideoControlsSpacer } from "./index";
import { frameMomentTime, frameStepTime, useVideoPlayback } from "./use-video-playback";
import { useVideoControlsMenuFocus } from "./use-video-controls-menu-focus";
import { getVideoShortcut } from "./use-video-shortcuts";
import { useVideoTime } from "./use-video-time";

describe("frame math", () => {
  it("steps to the middle of the next or previous frame", () => {
    expect(frameStepTime(0, 24, 1)).toBeCloseTo(1.5 / 24);
    expect(frameStepTime(10 / 24, 24, 1)).toBeCloseTo(11.5 / 24);
    expect(frameStepTime(10 / 24, 24, -1)).toBeCloseTo(9.5 / 24);
    expect(frameStepTime(0.01, 30, -1)).toBeCloseTo(0.5 / 30);
  });

  it("reads a paused clock just short of a frame's edge as that frame", () => {
    const edge = 26 / 25;
    const clock = edge - 0.0006;
    expect(frameStepTime(clock, 25, 1)).toBeCloseTo(27.5 / 25);
    expect(frameMomentTime(clock, 25)).toBe(1.06);
    expect(shownTime(clock, null, 25)).toBe(edge);
    expect(frameMomentTime(edge - 0.002, 25)).toBe(1.02);
    expect(shownTime(edge - 0.002, null, 25)).toBe(edge - 0.002);
  });

  it("uses the picture's frame when it disagrees with the clock and the clock's when they agree", () => {
    expect(shownTime(1.05, 1.04, 25)).toBe(1.05);
    expect(shownTime(1.037, 1.04, 25)).toBe(1.04);
    expect(shownTime(1.085, 1.04, 25)).toBe(1.04);
    expect(frameMomentTime(1.23456, null)).toBe(1.235);
  });
});

describe("getVideoShortcut", () => {
  const region = document.createElement("div");
  const press = (
    key: string,
    target: Element = region,
    modifiers: Partial<Record<"metaKey" | "ctrlKey" | "altKey", boolean>> = {},
  ) =>
    getVideoShortcut({
      key,
      target,
      metaKey: false,
      ctrlKey: false,
      altKey: false,
      defaultPrevented: false,
      ...modifiers,
    });

  it("maps the player's keys", () => {
    expect(press(" ")).toBe("toggle-playing");
    expect(press("k")).toBe("toggle-playing");
    expect(press(",")).toBe("previous-frame");
    expect(press(".")).toBe("next-frame");
    expect(press("<")).toBe("slower");
    expect(press(">")).toBe("faster");
    expect(press("m")).toBe("toggle-muted");
    expect(press("f")).toBe("toggle-fullscreen");
    expect(press("t")).toBe("anchor-time");
    expect(press("x")).toBeNull();
  });

  it("never fires while typing, nor for Space on a button, nor with modifiers", () => {
    for (const tag of ["textarea", "input"]) {
      const field = document.createElement(tag);
      for (const key of [" ", "k", ",", ".", "<", ">", "m", "f", "t"]) {
        expect(press(key, field)).toBeNull();
      }
    }
    expect(press(" ", document.createElement("button"))).toBeNull();
    expect(press("k", document.createElement("button"))).toBe("toggle-playing");
    expect(press("f", region, { metaKey: true })).toBeNull();
    expect(press("k", region, { ctrlKey: true })).toBeNull();
    expect(press(".", region, { altKey: true })).toBeNull();
  });
});

describe("VideoControls", () => {
  const renderControls = (placement: "docked" | "overlay") =>
    mount({
      components: { VideoControls, VideoControlsButton, VideoControlsRow, VideoControlsSpacer },
      template: `
        <VideoControls :placement="placement" aria-label="Video controls">
          <VideoControlsRow>
            <VideoControlsButton aria-label="Play">Play</VideoControlsButton>
            <VideoControlsSpacer />
            <VideoControlsButton size="text" aria-label="Speed">1x</VideoControlsButton>
          </VideoControlsRow>
        </VideoControls>
      `,
      data: () => ({ placement }),
    });

  it("keeps the placement on its buttons and renders row, spacer and role group", async () => {
    const wrapper = renderControls("overlay");
    const root = wrapper.find('[data-slot="video-controls"]');
    expect(root.attributes("role")).toBe("group");
    expect(root.attributes("data-placement")).toBe("overlay");
    expect(root.attributes("aria-label")).toBe("Video controls");
    expect(root.classes()).toContain("absolute");
    const buttons = wrapper.findAll("button");
    expect(buttons[0]?.classes()).toContain("text-current");
    expect(buttons[1]?.classes()).toContain("font-mono");
    expect(buttons[1]?.classes()).toContain("text-mono-meta");
    expect(wrapper.find('[data-slot="video-controls-spacer"]').attributes("aria-hidden")).toBe(
      "true",
    );
    expect(wrapper.find('[data-slot="video-controls-row"]').exists()).toBe(true);
  });

  it("keeps focus where it was on a mouse press unless the press was prevented", async () => {
    const pressed = vi.fn();
    const wrapper = mount(VideoControlsButton, {
      props: { onMousedown: pressed },
      slots: { default: "Play" },
    });
    const event = new MouseEvent("mousedown", { cancelable: true });
    wrapper.element.dispatchEvent(event);
    expect(pressed).toHaveBeenCalledOnce();
    expect(event.defaultPrevented).toBe(true);
  });

  it("lets callers override default root and button attributes", () => {
    const controls = mount(VideoControls, {
      attrs: {
        "data-slot": "custom-controls",
        "data-placement": "custom",
        role: "region",
      },
    });
    expect(controls.attributes("data-slot")).toBe("custom-controls");
    expect(controls.attributes("data-placement")).toBe("custom");
    expect(controls.attributes("role")).toBe("region");

    const button = mount(VideoControlsButton, { attrs: { type: "submit" } });
    expect(button.attributes("type")).toBe("submit");
  });
});

describe("useVideoPlayback", () => {
  it("reads the element's state and drives its actions while keeping the element the source of truth", () => {
    const events = new Map<string, Set<() => void>>();
    const buffered = { length: 1, start: () => 0, end: () => 30 };
    const fake = {
      tagName: "VIDEO",
      paused: true,
      ended: false,
      seeking: false,
      currentTime: 1.05,
      duration: 120,
      playbackRate: 1,
      muted: false,
      volume: 0.8,
      buffered,
      disablePictureInPicture: false,
      ownerDocument: { pictureInPictureEnabled: true, pictureInPictureElement: null },
      addEventListener: (name: string, listener: () => void) => {
        if (!events.has(name)) events.set(name, new Set());
        events.get(name)!.add(listener);
      },
      removeEventListener: () => {},
      pause: () => {},
    };
    const playback = useVideoPlayback();
    playback.ref(fake);
    expect(playback.element).toBe(fake);
    expect(playback.duration).toBe(120);
    expect(playback.bufferedEnd).toBe(30);
    expect(playback.getCurrentTime()).toBe(1.05);
    playback.seek(999);
    expect(fake.currentTime).toBe(120);
    fake.playbackRate = 1;
    playback.stepPlaybackRate(1);
    expect(fake.playbackRate).toBe(1.25);
    playback.stepPlaybackRate(-1);
    expect(fake.playbackRate).toBe(1);
    playback.toggleMuted();
    expect(fake.muted).toBe(true);
    expect(playback.canPictureInPicture).toBe(true);
  });
});

describe("useVideoControlsMenuFocus", () => {
  const pointer = (target: HTMLElement) => ({ currentTarget: target }) as unknown as PointerEvent;
  const keyboard = (target: HTMLElement) => ({ currentTarget: target }) as unknown as KeyboardEvent;

  function setup() {
    const composer = document.createElement("input");
    const trigger = document.createElement("button");
    const menu = document.createElement("div");
    const item = document.createElement("button");
    menu.setAttribute("role", "menu");
    menu.tabIndex = -1;
    menu.append(item);
    document.body.append(composer, trigger, menu);
    return { composer, item, menu, trigger };
  }

  it("returns a pointer-opened menu to where focus was, not to its trigger", () => {
    const { composer, menu, trigger } = setup();
    const focus = useVideoControlsMenuFocus();
    composer.focus();
    focus.triggerProps.onPointerdown(pointer(trigger));
    menu.focus();
    expect(focus.finalFocus()).toBe(false);
    expect(document.activeElement).toBe(composer);
  });

  it("keeps the remembered focus when a second pointer press closes the menu", () => {
    const { composer, item, trigger } = setup();
    const focus = useVideoControlsMenuFocus();
    composer.focus();
    focus.triggerProps.onPointerdown(pointer(trigger));
    trigger.setAttribute("aria-expanded", "true");
    item.focus();
    focus.triggerProps.onPointerdown(pointer(trigger));
    expect(focus.finalFocus()).toBe(false);
    expect(document.activeElement).toBe(composer);
  });

  it("returns from the menu on pointer close, but leaves focus moved by an item", () => {
    const { composer, item, trigger } = setup();
    const focus = useVideoControlsMenuFocus();
    composer.focus();
    focus.triggerProps.onPointerdown(pointer(trigger));
    item.focus();
    expect(focus.finalFocus()).toBe(false);
    expect(document.activeElement).toBe(composer);

    focus.triggerProps.onPointerdown(pointer(trigger));
    composer.focus();
    expect(focus.finalFocus()).toBe(false);
    expect(document.activeElement).toBe(composer);
  });

  it("lets the trigger reclaim focus after a keyboard-open", () => {
    const { composer, item, trigger } = setup();
    const focus = useVideoControlsMenuFocus();
    composer.focus();
    focus.triggerProps.onKeydown(keyboard(trigger));
    item.focus();
    expect(focus.finalFocus()).toBe(true);
    expect(document.activeElement).toBe(item);
  });

  it("lets the menu return focus normally when the remembered element is gone", () => {
    const { composer, menu, trigger } = setup();
    const focus = useVideoControlsMenuFocus();
    composer.focus();
    focus.triggerProps.onPointerdown(pointer(trigger));
    composer.remove();
    menu.focus();
    expect(focus.finalFocus()).toBe(true);
  });
});

describe("useVideoTime", () => {
  it("tracks media events, animation frames, ended state and element replacement", async () => {
    const video = document.createElement("video");
    Object.defineProperties(video, {
      currentTime: { configurable: true, writable: true, value: 1.2 },
      ended: { configurable: true, writable: true, value: false },
      paused: { configurable: true, writable: true, value: true },
      seeking: { configurable: true, writable: true, value: false },
    });
    const requestFrame = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(7);
    const cancelFrame = vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    const element = ref<HTMLVideoElement | null>(video);
    const scope = effectScope();
    const time = scope.run(() =>
      useVideoTime({
        get element() {
          return element.value;
        },
        frameRate: 25,
      }),
    )!;

    expect(time.value).toBeCloseTo(1.2);
    video.currentTime = 2;
    video.dispatchEvent(new Event("timeupdate"));
    expect(time.value).toBe(2);

    Reflect.set(video, "ended", true);
    video.dispatchEvent(new Event("timeupdate"));
    expect(time.value).toBe(2);

    Reflect.set(video, "ended", false);
    Reflect.set(video, "paused", false);
    video.dispatchEvent(new Event("play"));
    expect(requestFrame).toHaveBeenCalled();
    Reflect.set(video, "paused", true);
    video.dispatchEvent(new Event("pause"));
    expect(cancelFrame).toHaveBeenCalledWith(7);

    element.value = null;
    await nextTick();
    expect(time.value).toBe(0);
    scope.stop();
    requestFrame.mockRestore();
    cancelFrame.mockRestore();
  });
});

describe("watchPresentedFrame", () => {
  it("shares callbacks, follows seeking, and stops once the last listener leaves", () => {
    const video = document.createElement("video");
    Object.defineProperties(video, {
      paused: { configurable: true, writable: true, value: true },
      seeking: { configurable: true, writable: true, value: false },
    });
    let frameCallback: ((now: number, metadata: { mediaTime: number }) => void) | null = null;
    let handle = 0;
    const cancel = vi.fn();
    Object.assign(video, {
      requestVideoFrameCallback: (callback: typeof frameCallback) => {
        frameCallback = callback;
        return ++handle;
      },
      cancelVideoFrameCallback: cancel,
    });

    expect(canWatchPresentedFrames(video)).toBe(true);
    const first = vi.fn();
    const second = vi.fn();
    const stopFirst = watchPresentedFrame(video, first);
    const stopSecond = watchPresentedFrame(video, second);

    frameCallback!(0, { mediaTime: 0.4 });
    expect(presentedFrameTime(video)).toBe(0.4);
    expect(first).toHaveBeenCalledOnce();
    expect(second).toHaveBeenCalledOnce();

    Reflect.set(video, "seeking", true);
    video.dispatchEvent(new Event("seeking"));
    expect(presentedFrameTime(video)).toBeNull();
    expect(first).toHaveBeenCalledTimes(2);

    Reflect.set(video, "seeking", false);
    frameCallback!(0, { mediaTime: 0.8 });
    expect(presentedFrameTime(video)).toBe(0.8);
    expect(second).toHaveBeenCalledTimes(3);

    stopFirst();
    expect(presentedFrameTime(video)).toBe(0.8);
    stopSecond();
    expect(presentedFrameTime(video)).toBeNull();
    expect(cancel).toHaveBeenCalledWith(handle);
  });
});
