import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Absolute path to `apps/backend/drizzle`.
 *
 * This module lives next to `migrate.ts` and `baseline.ts`, so the relative
 * depth is identical for both. Keeping the resolution here stops the runner
 * and the one-time baseline script from drifting apart (which previously sent
 * the baseline script to `/app/apps/drizzle` in the container image).
 */
export const MIGRATIONS_DIR = fileURLToPath(
  new URL("../../drizzle/", import.meta.url),
);

/**
 * Fail fast with an actionable message when the image is missing the
 * committed migrations instead of surfacing a bare ENOENT.
 */
export function assertMigrationsDirExists(
  dir: string = MIGRATIONS_DIR,
): string {
  if (!existsSync(dir)) {
    throw new Error(
      `Migration directory not found at ${dir}. ` +
        "The container image must include apps/backend/drizzle.",
    );
  }
  return dir;
}
