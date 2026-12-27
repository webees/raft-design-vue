export interface ApiSurfaceCheckOptions {
  uiRoot?: string;
  root?: string;
  compilerScript?: string;
  manifest?: { components: Record<string, { status?: string }> };
  upstreamSource?: string;
  requireBarrels?: boolean;
  probeName?: string;
}

export type ApiSurfaceCheckResult =
  | {
      ok: true;
      counts: {
        rootValues: number;
        rootTypes: number;
        wipValues: number;
        wipTypes: number;
      };
    }
  | {
      ok: false;
      reason?: string;
      missing?: string[];
      unrelated?: string[];
      output?: string;
    };

export function runApiSurfaceCheck(options?: ApiSurfaceCheckOptions): ApiSurfaceCheckResult;
