import { inject, provide, type InjectionKey } from "vue";

export type VideoControlsPlacement = "docked" | "overlay";

const key: InjectionKey<() => VideoControlsPlacement> = Symbol("video-controls-placement");

export function provideVideoControlsPlacement(placement: () => VideoControlsPlacement) {
  provide(key, placement);
}

export function useVideoControlsPlacement() {
  return inject(key, () => "docked" as VideoControlsPlacement);
}
