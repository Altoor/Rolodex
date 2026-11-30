#!/usr/bin/env tsx
/**
 * Migration runner for the Rolodex backend.
 *
 * Uses the drizzle-orm migrator (no `drizzle-kit` CLI needed) to apply
 * pending migrations from `apps/backend/drizzle/` at container startup.
 *
 * Fresh databases: the migrator creates the schema, `__drizzle_migrations`
 * table, and applies all migrations in the journal.
 *
 * Existing databases baselined with `baseline.ts`: the `__drizzle_migrations`
 * table already exists and records the baseline migration, so the migrator
 * is a no-op.
 *
 * Run manually: `pnpm --filter backend migrate`
 */
import { fileURLToPath } from "node:url";
import "dotenv/config";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "@repo/db";

const DRIZZLE_DIR = fileURLToPath(
  new URL("../../drizzle/", import.meta.url),
);

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required for migration");
  }

  // The db proxy requires DATABASE_URL to be set (checked in @repo/db/client).
  console.info("[migrate] starting migration check");

  try {
    await migrate(db, { migrationsFolder: DRIZZLE_DIR });
    console.info("[migrate] done — no pending migrations");
  } catch (err) {
    console.error("[migrate] migration failed:", err);
    process.exit(1);
  }
}

main();
