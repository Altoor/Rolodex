import { hueFromSeed, hueFromString } from "./hue";

interface CategoryIdentity {
  id?: number | null;
  name: string;
}

/**
 * Picks a stable hue for a category. Saved categories use their id, so the
 * colour never changes when they are renamed; unsaved names hash instead.
 */
export function categoryHue(category: CategoryIdentity): number {
  if (typeof category.id === "number" && category.id > 0) {
    return hueFromSeed(category.id);
  }

  return hueFromString(category.name);
}
