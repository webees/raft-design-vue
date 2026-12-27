import { shallowRef, watch } from "vue";
import { videoFrameTime, watchPresentedFrame } from "./presented-frame";
import type { VideoPlayback } from "./use-video-playback";

const TIME_EVENTS = ["timeupdate", "seeking", "seeked", "loadedmetadata", "emptied"] as const;

const FALLBACK_FRAME_RATE = 30;

export function useVideoTime(
  playback: Pick<VideoPlayback, "element"> & Partial<Pick<VideoPlayback, "frameRate">>,
) {
  const frameRate = playback.frameRate ?? FALLBACK_FRAME_RATE;
  const time = shallowRef(0);

  watch(
    () => playback.element,
    (element, _previous, onCleanup) => {
      if (!element) {
        time.value = 0;
        return;
      }
      const view = element.ownerDocument.defaultView;
      let frame = 0;
      const read = () => (element.ended ? element.currentTime : videoFrameTime(element, frameRate));
      const onChange = () => {
        const next = read();
        if (Object.is(next, time.value)) return;
        time.value = next;
      };
      const tick = () => {
        onChange();
        frame = view?.requestAnimationFrame(tick) ?? 0;
      };
      const start = () => {
        view?.cancelAnimationFrame(frame);
        tick();
      };
      const stop = () => {
        view?.cancelAnimationFrame(frame);
        onChange();
      };
      onChange();
      for (const name of TIME_EVENTS) element.addEventListener(name, onChange);
      element.addEventListener("play", start);
      element.addEventListener("playing", start);
      element.addEventListener("pause", stop);
      element.addEventListener("ended", stop);
      if (!element.paused) start();
      const unwatch = watchPresentedFrame(element, onChange);
      onCleanup(() => {
        unwatch();
        view?.cancelAnimationFrame(frame);
        for (const name of TIME_EVENTS) element.removeEventListener(name, onChange);
        element.removeEventListener("play", start);
        element.removeEventListener("playing", start);
        element.removeEventListener("pause", stop);
        element.removeEventListener("ended", stop);
      });
    },
    { immediate: true },
  );
  return time;
}
