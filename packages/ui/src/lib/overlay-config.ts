import { omitAttrs } from "./attrs";

export interface OverlaySettings {
  className?: string;
  class?: string;
  layer?: 0 | 1;
  [key: string]: unknown;
}

export type OverlayConfig = boolean | OverlaySettings;

export interface PortalConfig {
  className?: string;
  class?: string;
  to?: string | HTMLElement | null;
  disabled?: boolean;
  [key: string]: unknown;
}

export function overlaySettings(overlay: OverlayConfig | undefined): OverlaySettings | undefined {
  return typeof overlay === "object" && overlay !== null ? overlay : undefined;
}

export function mergeClassNames(...parts: unknown[]): string | undefined {
  const value = parts.filter((part): part is string => typeof part === "string" && part.length > 0);
  return value.length > 0 ? value.join(" ") : undefined;
}

export function overlayAttributes(
  overlay?: OverlayConfig,
  omitted: readonly string[] = [],
): Record<string, unknown> {
  return omitAttrs(overlaySettings(overlay) ?? {}, "className", "class", ...omitted);
}

export function portalAttributes(portalProps: PortalConfig | undefined): Record<string, unknown> {
  return omitAttrs(portalProps ?? {}, "className", "class", "to", "disabled");
}

export function portalClassNames(portalProps: PortalConfig | undefined): string | undefined {
  return mergeClassNames(portalProps?.className, portalProps?.class);
}

export function resolvePortalTarget(
  direct?: string | HTMLElement | null,
  portalProps?: PortalConfig,
  fallback?: string,
): string | HTMLElement | undefined {
  return direct ?? portalProps?.to ?? fallback;
}
