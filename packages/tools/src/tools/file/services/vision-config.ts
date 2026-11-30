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
  if (!Number.isFinite(parsed)) return fallback;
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

/** Shape written back into the tool output for each successful model call. */
export interface VisionTextFields {
  description?: string;
  ocr?: string;
  visionModel?: string;
  ocrModel?: string;
}

export interface VisionResultFields {
  kind: "description" | "ocr";
  model: string;
  text: string;
}

/**
 * Records one vision result. OCR-only runs also fill `visionModel` so existing
 * tasks that read that field keep working; a description result always wins
 * when both were requested.
 */
export function recordVisionText(
  text: VisionTextFields,
  result: VisionResultFields,
): void {
  text[result.kind] = result.text;

  if (result.kind === "description") {
    text.visionModel = result.model;
    return;
  }

  text.ocrModel = result.model;
  text.visionModel ??= result.model;
}

/**
 * Loads models in the same order the requests will run. Serial execution must
 * not preload both the vision and OCR models at once on memory-constrained
 * hosts.
 */
export async function runModelLoads(
  models: readonly string[],
  load: (model: string) => Promise<void>,
  execution: VisionExecution,
): Promise<void> {
  if (execution === "parallel") {
    await Promise.all(models.map(load));
    return;
  }

  await settleSequentially(models, load);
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
