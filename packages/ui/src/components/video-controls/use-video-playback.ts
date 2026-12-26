import { computed, reactive, shallowRef, watch } from "vue";
import { frameIndexAt, videoFrameTime, watchPresentedFrame } from "./presented-frame";

/** The speeds a Raft player offers, slowest first. */
export const PLAYBACK_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2] as const;

const FALLBACK_FRAME_RATE = 30;

/**
 * What changes only on the video's events (play, pause, speed, volume, length, loading), never
 * every frame. The current time is `useVideoTime`'s, so a component that reads it re-renders
 * alone while the video plays.
 */
export interface VideoPlaybackState {
  playing: boolean;
  /** Seconds; `NaN` until the metadata has loaded. */
  duration: number;
  /** Where the buffered range around the current time ends, in seconds. */
  bufferedEnd: number;
  playbackRate: number;
  muted: boolean;
  volume: number;
  pictureInPicture: boolean;
}

export interface VideoPlayback extends VideoPlaybackState {
  /** Pass to the `<video>`'s `ref`. */
  ref: (element: unknown) => void;
  element: HTMLVideoElement | null;
  canPictureInPicture: boolean;
  getCurrentTime: () => number;
  frameRate: number;
  play: () => void;
  pause: () => void;
  togglePlaying: () => void;
  seek: (seconds: number) => void;
  stepFrame: (direction: -1 | 1) => void;
  setPlaybackRate: (rate: number) => void;
  stepPlaybackRate: (direction: -1 | 1) => void;
  toggleMuted: () => void;
  togglePictureInPicture: () => void;
}

export interface UseVideoPlaybackOptions {
  frameRate?: number;
  playbackRates?: readonly number[];
}

const IDLE: VideoPlaybackState = {
  playing: false,
  duration: Number.NaN,
  bufferedEnd: 0,
  playbackRate: 1,
  muted: false,
  volume: 1,
  pictureInPicture: false,
};

function read(element: HTMLVideoElement): VideoPlaybackState {
  const time = element.currentTime;
  let bufferedEnd = 0;
  for (let index = 0; index < element.buffered.length; index += 1) {
    if (element.buffered.start(index) <= time + 0.5 && element.buffered.end(index) >= time) {
      bufferedEnd = element.buffered.end(index);
    }
  }
  return {
    playing: !element.paused && !element.ended,
    duration: element.duration,
    bufferedEnd,
    playbackRate: element.playbackRate,
    muted: element.muted,
    volume: element.volume,
    pictureInPicture: element.ownerDocument.pictureInPictureElement === element,
  };
}

function same(a: VideoPlaybackState, b: VideoPlaybackState) {
  return (
    a.playing === b.playing &&
    Object.is(a.duration, b.duration) &&
    a.bufferedEnd === b.bufferedEnd &&
    a.playbackRate === b.playbackRate &&
    a.muted === b.muted &&
    a.volume === b.volume &&
    a.pictureInPicture === b.pictureInPicture
  );
}

export function frameStepTime(time: number, frameRate: number, direction: -1 | 1) {
  const frame = frameIndexAt(time, frameRate);
  return Math.max(frame + direction + 0.5, 0.5) / frameRate;
}

export function frameMomentTime(time: number, frameRate?: number | null) {
  if (!Number.isFinite(time)) return 0;
  const moment =
    frameRate && Number.isFinite(frameRate) && frameRate > 0
      ? (frameIndexAt(time, frameRate) + 0.5) / frameRate
      : time;
  return Math.round(Math.max(0, moment) * 1000) / 1000;
}

const EVENTS = [
  "play",
  "playing",
  "pause",
  "ended",
  "durationchange",
  "loadedmetadata",
  "progress",
  "seeked",
  "ratechange",
  "volumechange",
  "enterpictureinpicture",
  "leavepictureinpicture",
] as const;

export function useVideoPlayback({
  frameRate = FALLBACK_FRAME_RATE,
  playbackRates = PLAYBACK_RATES,
}: UseVideoPlaybackOptions = {}): VideoPlayback {
  const element = shallowRef<HTMLVideoElement | null>(null);
  const state = reactive<VideoPlaybackState>({ ...IDLE });

  watch(
    element,
    (current, _previous, onCleanup) => {
      if (!current) {
        Object.assign(state, IDLE);
        return;
      }
      let last: VideoPlaybackState | null = null;
      const update = () => {
        const next = read(current);
        if (last && same(last, next)) return;
        last = next;
        Object.assign(state, next);
      };
      for (const name of EVENTS) current.addEventListener(name, update);
      update();
      onCleanup(() => {
        for (const name of EVENTS) current.removeEventListener(name, update);
      });
    },
    { immediate: true, flush: "sync" },
  );
  watch(
    element,
    (current, _previous, onCleanup) => {
      if (current) onCleanup(watchPresentedFrame(current));
    },
    { immediate: true },
  );

  const canPictureInPicture = computed(() => {
    const current = element.value;
    return Boolean(
      current?.ownerDocument.pictureInPictureEnabled && !current.disablePictureInPicture,
    );
  });

  const setElement = (value: unknown) => {
    const candidate =
      value && typeof value === "object" && (value as Element).tagName === "VIDEO"
        ? (value as HTMLVideoElement)
        : null;
    element.value = candidate;
  };
  const getCurrentTime = () => (element.value ? videoFrameTime(element.value, frameRate) : 0);
  const play = () => {
    const current = element.value;
    if (current) void Promise.resolve(current.play()).catch(() => {});
  };
  const pause = () => element.value?.pause();
  const togglePlaying = () => {
    const current = element.value;
    if (!current) return;
    if (current.paused || current.ended) void Promise.resolve(current.play()).catch(() => {});
    else current.pause();
  };
  const seek = (seconds: number) => {
    const current = element.value;
    if (!current) return;
    const end = Number.isFinite(current.duration) ? current.duration : seconds;
    current.currentTime = Math.min(Math.max(seconds, 0), end);
  };
  const stepFrame = (direction: -1 | 1) => {
    const current = element.value;
    if (!current) return;
    current.pause();
    seek(frameStepTime(videoFrameTime(current, frameRate), frameRate, direction));
  };
  const setPlaybackRate = (rate: number) => {
    if (element.value) element.value.playbackRate = rate;
  };
  const stepPlaybackRate = (direction: -1 | 1) => {
    const current = element.value;
    if (!current) return;
    const rates = [...playbackRates].sort((a, b) => a - b);
    const now = current.playbackRate;
    const next =
      direction > 0
        ? rates.find((rate) => rate > now)
        : [...rates].reverse().find((rate) => rate < now);
    if (next !== undefined) current.playbackRate = next;
  };
  const toggleMuted = () => {
    if (element.value) element.value.muted = !element.value.muted;
  };
  const togglePictureInPicture = () => {
    const current = element.value;
    if (!current) return;
    const doc = current.ownerDocument;
    if (doc.pictureInPictureElement === current) {
      void Promise.resolve(doc.exitPictureInPicture()).catch(() => {});
    } else if (doc.pictureInPictureEnabled) {
      void Promise.resolve(current.requestPictureInPicture()).catch(() => {});
    }
  };

  return {
    get playing() {
      return state.playing;
    },
    get duration() {
      return state.duration;
    },
    get bufferedEnd() {
      return state.bufferedEnd;
    },
    get playbackRate() {
      return state.playbackRate;
    },
    get muted() {
      return state.muted;
    },
    get volume() {
      return state.volume;
    },
    get pictureInPicture() {
      return state.pictureInPicture;
    },
    get element() {
      return element.value;
    },
    get canPictureInPicture() {
      return canPictureInPicture.value;
    },
    ref: setElement,
    frameRate,
    getCurrentTime,
    play,
    pause,
    togglePlaying,
    seek,
    stepFrame,
    setPlaybackRate,
    stepPlaybackRate,
    toggleMuted,
    togglePictureInPicture,
  };
}
