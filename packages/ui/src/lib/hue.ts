import type { CSSProperties } from "react";

const GOLDEN_ANGLE = 137.508;

/** Stable 32-bit hash so the same text always gets the same hue. */
export function hashString(value: string): number {
  let hash = 0;

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }

  return hash;
}

/** Spreads sequential seeds around the colour wheel using the golden angle. */
export function hueFromSeed(seed: number): number {
  return Math.round((seed * GOLDEN_ANGLE) % 360) % 360;
}

/** Stable hue for arbitrary text, such as an unsaved name or a path. */
export function hueFromString(value: string): number {
  return hueFromSeed(hashString(value));
}

/** Sets the shared `--hue` variable consumed by `HueBadge`. */
export function hueStyle(hue: number): CSSProperties {
  return { "--hue": hue } as CSSProperties;
}
