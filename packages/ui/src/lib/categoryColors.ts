import type { CSSProperties } from "react";

interface CategoryIdentity {
  id?: number | null;
  name: string;
}

function hashName(name: string): number {
  let hash = 0;

  for (let index = 0; index < name.length; index += 1) {
    hash = (hash * 31 + name.charCodeAt(index)) % 100_000;
  }

  return hash + 1;
}

/**
 * Picks a stable hue for a category. Saved categories use their id, so the
 * colour never changes when they are renamed; unsaved names hash instead.
 */
export function categoryHue(category: CategoryIdentity): number {
  const seed =
    typeof category.id === "number" && category.id > 0
      ? category.id
      : hashName(category.name);

  return Math.round((seed * 137.508) % 360);
}

export function categoryHueStyle(category: CategoryIdentity): CSSProperties {
  return { "--category-hue": categoryHue(category) } as CSSProperties;
}
