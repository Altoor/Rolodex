export type VisionExecution = "serial" | "parallel";

/** Default to serial: two CPU-bound models running at once compete for cores. */
export function parseVisionExecution(
  value: string | undefined,
): VisionExecution {
  return value?.trim().toLowerCase() === "parallel" ? "parallel" : "serial";
}

/**
 * Longest image edge, in pixels, before sending an image to a model. Ollama
 * caps vision tokens anyway, so larger images only add decode time. Zero or a
 * negative value disables downscaling.
 */
export function parseMaxImageEdge(
  value: string | undefined,
  fallback = 1600,
): number {
  const raw = value?.trim();
  if (!raw) return fallback;

  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed < 0) return fallback;
  return Math.floor(parsed);
}

/** JPEG quality used when re-encoding a downscaled image. */
export function parseImageQuality(
  value: string | undefined,
  fallback = 88,
): number {
  const raw = value?.trim();
  if (!raw) return fallback;

  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(100, Math.max(1, Math.floor(parsed)));
}

export function shouldDownscale(
  width: number,
  height: number,
  maxEdge: number,
): boolean {
  if (maxEdge <= 0) return false;
  return Math.max(width, height) > maxEdge;
}

/**
 * Runs jobs one at a time and returns the same shape as `Promise.allSettled`,
 * so one failure never discards the others.
 */
export async function settleSequentially<T, R>(
  items: readonly T[],
  run: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
  const results: PromiseSettledResult<R>[] = [];

  for (const item of items) {
    try {
      results.push({ status: "fulfilled", value: await run(item) });
    } catch (reason) {
      results.push({ status: "rejected", reason });
    }
  }

  return results;
}
