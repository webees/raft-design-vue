import { afterEach, describe, expect, it, vi } from "vitest";

import { useVideoPlayback } from "./use-video-playback";

type BufferedRange = [start: number, end: number];

function fakeVideo(ranges: BufferedRange[] = []) {
  const listeners = new Map<string, Set<() => void>>();
  const doc = {
    pictureInPictureEnabled: true,
    pictureInPictureElement: null as unknown,
    exitPictureInPicture: vi.fn(() => Promise.resolve()),
  };
  doc.exitPictureInPicture.mockImplementation(async () => {
    doc.pictureInPictureElement = null;
  });
  const state = {
    paused: true,
    ended: false,
    seeking: false,
    currentTime: 0,
    duration: Number.NaN,
    playbackRate: 1,
    muted: false,
    volume: 1,
  };
  const video = {
    tagName: "VIDEO",
    ownerDocument: doc,
    disablePictureInPicture: false,
    get paused() {
      return state.paused;
    },
    get ended() {
      return state.ended;
    },
    get seeking() {
      return state.seeking;
    },
    get currentTime() {
      return state.currentTime;
    },
    set currentTime(value: number) {
      state.currentTime = value;
    },
    get duration() {
      return state.duration;
    },
    set duration(value: number) {
      state.duration = value;
    },
    get playbackRate() {
      return state.playbackRate;
    },
    set playbackRate(value: number) {
      state.playbackRate = value;
    },
    get muted() {
      return state.muted;
    },
    set muted(value: boolean) {
      state.muted = value;
    },
    get volume() {
      return state.volume;
    },
    set volume(value: number) {
      state.volume = value;
    },
    buffered: {
      get length() {
        return ranges.length;
      },
      start: (index: number) => ranges[index]![0],
      end: (index: number) => ranges[index]![1],
    },
    addEventListener: vi.fn((name: string, listener: () => void) => {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name)!.add(listener);
    }),
    removeEventListener: vi.fn((name: string, listener: () => void) => {
      listeners.get(name)?.delete(listener);
    }),
    pause: vi.fn(() => {
      state.paused = true;
      emit("pause");
    }),
    play: vi.fn(() => {
      state.paused = false;
      emit("play");
      return Promise.resolve();
    }),
    requestPictureInPicture: vi.fn(() => Promise.resolve()),
  };
  video.requestPictureInPicture.mockImplementation(async () => {
    doc.pictureInPictureElement = video;
  });
  const emit = (name: string) => {
    for (const listener of listeners.get(name) ?? []) listener();
  };
  return { video, doc, state, emit, listeners };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useVideoPlayback", () => {
  it("follows the media state through its events", () => {
    const { video, state, emit } = fakeVideo();
    const playback = useVideoPlayback();
    playback.ref(video);
    expect(playback.playing).toBe(false);

    state.paused = false;
    emit("play");
    expect(playback.playing).toBe(true);
    state.paused = true;
    emit("pause");
    expect(playback.playing).toBe(false);

    state.duration = 90;
    emit("durationchange");
    expect(playback.duration).toBe(90);
    state.volume = 0.4;
    emit("volumechange");
    expect(playback.volume).toBe(0.4);
  });

  it("reads the buffered range that holds the playhead, within half a second", () => {
    const { video, state, emit } = fakeVideo([
      [0, 10],
      [12, 30],
    ]);
    const playback = useVideoPlayback();
    playback.ref(video);
    expect(playback.bufferedEnd).toBe(10);

    state.currentTime = 11.6;
    emit("progress");
    expect(playback.bufferedEnd).toBe(30);

    state.currentTime = 40;
    emit("progress");
    expect(playback.bufferedEnd).toBe(0);
  });

  it("plays, pauses and toggles while swallowing rejected play promises", async () => {
    const { video, state } = fakeVideo();
    const playback = useVideoPlayback();
    playback.ref(video);

    playback.play();
    expect(video.play).toHaveBeenCalledTimes(1);
    state.paused = true;
    playback.togglePlaying();
    expect(video.play).toHaveBeenCalledTimes(2);
    state.paused = true;
    state.ended = true;
    playback.togglePlaying();
    expect(video.play).toHaveBeenCalledTimes(3);

    video.play.mockRejectedValueOnce(new Error("blocked"));
    playback.play();
    await Promise.resolve();
    playback.pause();
    expect(video.pause).toHaveBeenCalled();
    expect(playback.playing).toBe(false);
  });

  it("seeks within the media and falls back to the requested time while unloaded", () => {
    const { video, state } = fakeVideo();
    const playback = useVideoPlayback();
    playback.ref(video);

    playback.seek(50);
    expect(state.currentTime).toBe(50);
    state.duration = 120;
    playback.seek(999);
    expect(state.currentTime).toBe(120);
    playback.seek(-5);
    expect(state.currentTime).toBe(0);
  });

  it("steps whole frames and quantizes the paused time to the shown frame", () => {
    const { video, state } = fakeVideo();
    const playback = useVideoPlayback({ frameRate: 24 });
    playback.ref(video);

    state.currentTime = 10 / 24;
    playback.stepFrame(1);
    expect(video.pause).toHaveBeenCalled();
    expect(state.currentTime).toBeCloseTo(11.5 / 24);

    state.currentTime = 0.01;
    playback.stepFrame(-1);
    expect(state.currentTime).toBeCloseTo(0.5 / 24);
    expect(playback.getCurrentTime()).toBeCloseTo(0.5 / 24);
  });

  it("walks the offered playback rates and stops at either end", () => {
    const { video, state } = fakeVideo();
    const playback = useVideoPlayback({ playbackRates: [2, 0.5, 1] });
    playback.ref(video);

    playback.stepPlaybackRate(1);
    expect(state.playbackRate).toBe(2);
    playback.stepPlaybackRate(1);
    expect(state.playbackRate).toBe(2);

    state.playbackRate = 0.5;
    playback.stepPlaybackRate(-1);
    expect(state.playbackRate).toBe(0.5);
    playback.stepPlaybackRate(1);
    expect(state.playbackRate).toBe(1);

    state.playbackRate = 1;
    playback.setPlaybackRate(1.5);
    expect(state.playbackRate).toBe(1.5);
  });

  it("toggles mute and picture-in-picture only when the document allows it", async () => {
    const { video, doc, state, emit } = fakeVideo();
    const playback = useVideoPlayback();
    playback.ref(video);
    expect(playback.canPictureInPicture).toBe(true);

    playback.toggleMuted();
    expect(state.muted).toBe(true);
    playback.toggleMuted();
    expect(state.muted).toBe(false);

    playback.togglePictureInPicture();
    expect(video.requestPictureInPicture).toHaveBeenCalledTimes(1);
    doc.pictureInPictureElement = video;
    emit("enterpictureinpicture");
    expect(playback.pictureInPicture).toBe(true);
    playback.togglePictureInPicture();
    expect(doc.exitPictureInPicture).toHaveBeenCalledTimes(1);

    doc.pictureInPictureElement = null;
    emit("leavepictureinpicture");
    expect(playback.pictureInPicture).toBe(false);

    const disabled = fakeVideo();
    disabled.doc.pictureInPictureEnabled = false;
    playback.ref(disabled.video);
    expect(playback.canPictureInPicture).toBe(false);
    playback.togglePictureInPicture();
    expect(disabled.video.requestPictureInPicture).not.toHaveBeenCalled();
  });

  it("accepts only video elements and detaches the previous one", () => {
    const first = fakeVideo();
    const second = fakeVideo();
    const playback = useVideoPlayback();
    playback.ref(first.video);
    expect(playback.element).toBe(first.video);

    playback.ref(second.video);
    expect(playback.element).toBe(second.video);
    expect(first.video.removeEventListener).toHaveBeenCalled();
    expect(first.listeners.get("play")?.size ?? 0).toBe(0);

    playback.ref(document.createElement("div"));
    expect(playback.element).toBeNull();
    expect(playback.getCurrentTime()).toBe(0);
    playback.play();
    playback.pause();
    playback.seek(10);
    playback.stepFrame(1);
    playback.stepPlaybackRate(1);
    playback.toggleMuted();
    playback.togglePictureInPicture();
    playback.togglePlaying();
  });
});
