#!/usr/bin/env tsx
/**
 * One-time baseline for existing Rolodex installations.
 *
 * Existing databases that were created with `drizzle-kit push` (or
 * `ensure-schema.ts`) have no `__drizzle_migrations` tracking table.
 * This script creates it and records the first migration as "applied" so
 * that the runtime migrator has nothing left to do.
 *
 * **Fresh** databases skip everything: the migrator will create the
 * `__drizzle_migrations` table itself and apply the migration normally.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Client } from "pg";
import { decideBaselineAction } from "./baseline-decision";
import { assertMigrationsDirExists } from "./migration-paths";

const MIGRATION_FOLDER = "20261130120554_chief_cardiac";

// Resolve (and verify) apps/backend/drizzle from the shared helper so this
// script cannot disagree with migrate.ts about the relative depth.
const MIGRATIONS_PATH = assertMigrationsDirExists();

// Epoch milliseconds derived from the folder prefix (YYYYMMDDHHmmss).
// This matches Drizzle's `folderMillis` used in the insert statement.
const FOLDER_MILLIS = 1796040354000;

/**
 * SHA-256 of the baseline migration SQL — must match the journal entry.
 */
const EXPECTED_HASH =
  "2f88220238b3af23a62b34b3e13c1c6cb241137a810a19a2eee864d2d55b3fa9";

const MIGRATION_SCHEMA = "drizzle";
const MIGRATION_TABLE = "__drizzle_migrations";

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to baseline the schema");
  }

  const client = new Client({ connectionString });
  await client.connect();

  try {
    // Decide what to do from two facts: is Drizzle already tracking this
    // database, and does the application schema exist at all?
    const { rows } = await client.query<{
      migrations_table: string | null;
      app_schema: string | null;
    }>(
      `SELECT
         to_regclass('${MIGRATION_SCHEMA}.${MIGRATION_TABLE}')::text AS migrations_table,
         to_regclass('public.users')::text AS app_schema`,
    );

    const action = decideBaselineAction({
      migrationsTableExists: Boolean(rows[0]?.migrations_table),
      appSchemaExists: Boolean(rows[0]?.app_schema),
    });

    if (action === "skip-existing") {
      console.info(
        `[baseline] ${MIGRATION_SCHEMA}.${MIGRATION_TABLE} already exists — skipping`,
      );
      return;
    }

    if (action === "skip-fresh") {
      console.info(
        "[baseline] fresh database — leaving schema creation to the migrator",
      );
      return;
    }

    console.info(`[baseline] creating ${MIGRATION_SCHEMA}.${MIGRATION_TABLE}`);

    // Verify the SQL hash matches our expected baseline before touching the DB.
    const sql = await readFile(
      join(MIGRATIONS_PATH, MIGRATION_FOLDER, "migration.sql"),
      "utf8",
    );
    const actualHash = createHash("sha256").update(sql).digest("hex");

    if (actualHash !== EXPECTED_HASH) {
      throw new Error(
        `Baseline migration hash mismatch: expected ${EXPECTED_HASH}, got ${actualHash}. ` +
          "Do not run this against a database that already has data from a different schema.",
      );
    }

    // Create schema and table using the exact same DDL Drizzle generates.
    await client.query(`CREATE SCHEMA IF NOT EXISTS ${MIGRATION_SCHEMA}`);
    await client.query(`
      CREATE TABLE IF NOT EXISTS "${MIGRATION_SCHEMA}"."${MIGRATION_TABLE}" (
        id SERIAL PRIMARY KEY,
        hash text NOT NULL,
        created_at bigint,
        name text,
        applied_at timestamp with time zone DEFAULT now()
      )
    `);

    // Record the baseline migration as applied.
    // This matches Drizzle's insert: ("hash", "created_at", "name")
    await client.query(
      `INSERT INTO "${MIGRATION_SCHEMA}"."${MIGRATION_TABLE}" (hash, created_at, name) VALUES ($1, $2, $3)`,
      [EXPECTED_HASH, FOLDER_MILLIS, MIGRATION_FOLDER],
    );

    console.info(
      `[baseline] recorded migration "${MIGRATION_FOLDER}" as applied`,
    );
  } finally {
    await client.end().catch(() => undefined);
  }
}

main().catch((err: unknown) => {
  console.error(
    "[baseline] failed:",
    err instanceof Error ? err.message : String(err),
  );
  process.exit(1);
});
