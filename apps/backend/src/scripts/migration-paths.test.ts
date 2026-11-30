import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  assertMigrationsDirExists,
  MIGRATIONS_DIR,
} from "./migration-paths";

describe("migration paths", () => {
  it("resolves to apps/backend/drizzle", () => {
    // Guards the exact bug that broke the container: the baseline script
    // resolved one directory too high (/app/apps/drizzle).
    expect(MIGRATIONS_DIR.replace(/\\/g, "/")).toMatch(
      /\/apps\/backend\/drizzle\/$/,
    );
  });

  it("contains at least one generated migration", () => {
    const migrations = readdirSync(MIGRATIONS_DIR).filter(
      (entry) =>
        !entry.includes(".") &&
        existsSync(join(MIGRATIONS_DIR, entry, "migration.sql")),
    );

    expect(migrations.length).toBeGreaterThan(0);
  });

  it("reports a missing directory with an actionable error", () => {
    expect(() => assertMigrationsDirExists("/definitely/not/here")).toThrow(
      /apps\/backend\/drizzle/,
    );
  });
});
