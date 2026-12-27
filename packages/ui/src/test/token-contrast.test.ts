import { describe, expect, it } from "vitest";

import tokens from "../tokens.json";

type Mode = "light" | "dark";
type Rgb = readonly [number, number, number];
type Oklch = { colorSpace: string; components: [number, number, number]; alpha?: number };
type TokenNode = {
  $value?: unknown;
  $extensions?: { "build.botiverse.raft"?: { modes?: Partial<Record<Mode, unknown>> } };
};

const tree = tokens as Record<string, unknown>;

const nodeAt = (path: string): TokenNode | undefined =>
  path
    .split(".")
    .reduce<unknown>((node, key) => (node as Record<string, unknown> | undefined)?.[key], tree) as
    | TokenNode
    | undefined;

const resolveOklch = (path: string, mode: Mode): Oklch => {
  const node = nodeAt(path);
  if (!node) throw new Error(`Unknown token ${path}`);
  const override = node.$extensions?.["build.botiverse.raft"]?.modes?.[mode];
  const value = override !== undefined ? override : node.$value;
  if (typeof value === "string") {
    const alias = /^\{(.+)\}$/.exec(value)?.[1];
    if (!alias) throw new Error(`Unsupported token value for ${path}`);
    return resolveOklch(alias, mode);
  }
  return value as Oklch;
};

const oklchToSrgb = ({ components: [lightness, chroma, hue] }: Oklch): Rgb => {
  const radians = (hue * Math.PI) / 180;
  const a = chroma * Math.cos(radians);
  const b = chroma * Math.sin(radians);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const encode = (channel: number) => {
    const value = Math.min(1, Math.max(0, channel));
    return value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
  };
  return [
    encode(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    encode(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    encode(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
};

type Color = { rgb: Rgb; alpha: number };

const colorAt = (path: string, mode: Mode): Color => {
  const value = resolveOklch(path, mode);
  return { rgb: oklchToSrgb(value), alpha: value.alpha ?? 1 };
};

const composite = (foreground: Color, background: Rgb): Rgb => {
  const channel = (index: number) =>
    foreground.rgb[index]! * foreground.alpha + background[index]! * (1 - foreground.alpha);
  return [channel(0), channel(1), channel(2)];
};

const linearize = (channel: number) =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

const luminance = ([red, green, blue]: Rgb) =>
  0.2126 * linearize(red) + 0.7152 * linearize(green) + 0.0722 * linearize(blue);

const contrast = (foreground: Color, background: Rgb): number => {
  const foregroundLuminance = luminance(composite(foreground, background));
  const backgroundLuminance = luminance(background);
  return (
    (Math.max(foregroundLuminance, backgroundLuminance) + 0.05) /
    (Math.min(foregroundLuminance, backgroundLuminance) + 0.05)
  );
};

const below = (entries: Array<[string, number]>, minimum: number): string[] =>
  entries
    .filter(([, value]) => value < minimum)
    .map(([label, value]) => `${label}: ${value.toFixed(2)} < ${minimum}`);

const MODES: readonly Mode[] = ["light", "dark"];
const BODY_TEXT = ["foreground.$root", "foreground.muted", "foreground.hint"] as const;

describe("token contrast", () => {
  it.each(MODES)("keeps text at 4.5:1 on surfaces, soft tints and the HUD in %s mode", (mode) => {
    const entries: Array<[string, number]> = [];
    for (const surface of [
      "layer.canvas",
      "layer.sidebar",
      "layer.card",
      "layer.popover",
      "layer.frame",
      "layer.code",
    ]) {
      const background = colorAt(surface, mode).rgb;
      for (const text of BODY_TEXT) {
        entries.push([`${text} on ${surface}`, contrast(colorAt(text, mode), background)]);
      }
    }
    for (const base of ["layer.canvas", "layer.card"]) {
      const baseColor = colorAt(base, mode).rgb;
      for (const tint of [
        "brand.soft",
        "info.soft",
        "attention.soft",
        "success.soft",
        "warning.soft",
        "danger.soft",
        "presence.busy-soft",
      ]) {
        const background = composite(colorAt(tint, mode), baseColor);
        for (const text of BODY_TEXT) {
          entries.push([
            `${text} on ${tint} over ${base}`,
            contrast(colorAt(text, mode), background),
          ]);
        }
      }
    }
    for (const text of ["foreground.on-hud", "foreground.on-hud-muted"]) {
      entries.push([
        `${text} on layer.hud`,
        contrast(colorAt(text, mode), colorAt("layer.hud", mode).rgb),
      ]);
    }
    expect(below(entries, 4.5)).toEqual([]);
  });

  it.each(MODES)("keeps status words at 4.5:1 on every layer in %s mode", (mode) => {
    const entries: Array<[string, number]> = [];
    for (const surface of ["layer.canvas", "layer.sidebar", "layer.card", "layer.popover"]) {
      const background = colorAt(surface, mode).rgb;
      for (const strong of [
        "danger.strong",
        "success.strong",
        "warning.strong",
        "info.strong",
        "attention.strong",
      ]) {
        entries.push([`${strong} on ${surface}`, contrast(colorAt(strong, mode), background)]);
      }
    }
    expect(below(entries, 4.5)).toEqual([]);
  });

  it.each(MODES)("keeps ink on stickers at 6.8:1 in %s mode", (mode) => {
    const ink = colorAt("sticker.ink", mode);
    const entries = [
      "sticker.paper",
      "selected",
      "you",
      "brand.400",
      "attention.400",
      "attention.500",
      "info.$root",
      "success.$root",
      "warning.$root",
      "danger.$root",
      "inactive.$root",
    ].map((fill): [string, number] => [
      `sticker.ink on ${fill}`,
      contrast(ink, colorAt(fill, mode).rgb),
    ]);
    expect(below(entries, 6.8)).toEqual([]);
  });
});
