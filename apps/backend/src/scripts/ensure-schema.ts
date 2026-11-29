import "dotenv/config";
import { execFileSync } from "node:child_process";
import { Client } from "pg";

/**
 * Safe schema bootstrap for container starts.
 *
 * `drizzle-kit push --force` can drop columns and is unsafe on every restart.
 * Fresh databases (no `users` table) still get a one-time push with no data to
 * lose; existing installations receive only additive, idempotent DDL here.
 */
const DDL: string[] = [
  `ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "isAdmin" boolean NOT NULL DEFAULT false`,

  `ALTER TABLE "fileEntries" ADD COLUMN IF NOT EXISTS "ownerId" integer`,
  `ALTER TABLE "fileEntries" ADD COLUMN IF NOT EXISTS "isPrivate" boolean NOT NULL DEFAULT false`,
  `ALTER TABLE "fileEntries" ADD COLUMN IF NOT EXISTS "isRoot" boolean NOT NULL DEFAULT false`,
  `CREATE INDEX IF NOT EXISTS "file_entries_owner_idx" ON "fileEntries" ("ownerId")`,
  `CREATE INDEX IF NOT EXISTS "file_entries_private_root_idx" ON "fileEntries" ("isPrivate", "isRoot")`,

  `ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultModelName" text`,
  `ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultDecisionModelName" text`,
  `ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultVisionModelName" text`,
  `ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultOcrModelName" text`,
  `ALTER TABLE "userSettings" ADD COLUMN IF NOT EXISTS "defaultOcrModelName" text`,

  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fileEntries_ownerId_users_id_fk') THEN
       ALTER TABLE "fileEntries" ADD CONSTRAINT "fileEntries_ownerId_users_id_fk"
         FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL;
     END IF;
   END $$`,

  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appSettings_defaultModelName_models_name_fkey') THEN
       ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultModelName_models_name_fkey"
         FOREIGN KEY ("defaultModelName") REFERENCES "models"("name") ON DELETE SET NULL;
     END IF;
   END $$`,
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appSettings_defaultDecisionModelName_models_name_fkey') THEN
       ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultDecisionModelName_models_name_fkey"
         FOREIGN KEY ("defaultDecisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;
     END IF;
   END $$`,
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appSettings_defaultVisionModelName_models_name_fkey') THEN
       ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultVisionModelName_models_name_fkey"
         FOREIGN KEY ("defaultVisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;
     END IF;
   END $$`,
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appSettings_defaultOcrModelName_models_name_fkey') THEN
       ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultOcrModelName_models_name_fkey"
         FOREIGN KEY ("defaultOcrModelName") REFERENCES "models"("name") ON DELETE SET NULL;
     END IF;
   END $$`,
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'userSettings_defaultOcrModelName_models_name_fkey') THEN
       ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_defaultOcrModelName_models_name_fkey"
         FOREIGN KEY ("defaultOcrModelName") REFERENCES "models"("name") ON DELETE SET NULL;
     END IF;
   END $$`,

  // Seed the earliest account as admin when the installation has none.
  `UPDATE "users" SET "isAdmin" = true
   WHERE "id" = (SELECT MIN("id") FROM "users")
     AND NOT EXISTS (SELECT 1 FROM "users" WHERE "isAdmin" = true)`,

  // Roots are installation-wide and must be public.
  `UPDATE "fileEntries" SET "isRoot" = false WHERE "isRoot" = true AND "isPrivate" = true`,
  `WITH ranked AS (
     SELECT "id", row_number() OVER (ORDER BY "id") AS rn
     FROM "fileEntries"
     WHERE "isRoot" = true AND "deletedAt" IS NULL
   )
   UPDATE "fileEntries" SET "isRoot" = false
   WHERE "id" IN (SELECT "id" FROM ranked WHERE rn > 1)`,
];

async function main(): Promise<void> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to ensure the schema");
  }

  const client = new Client({ connectionString });
  await client.connect();

  try {
    const { rows } = await client.query<{ table: string | null }>(
      `SELECT to_regclass('public.users')::text AS "table"`,
    );

    if (!rows[0]?.table) {
      console.info(
        "[schema] empty database detected; running a one-time drizzle push",
      );
      await client.end();
      execFileSync("pnpm", ["exec", "drizzle-kit", "push", "--force"], {
        stdio: "inherit",
      });
      return;
    }

    await client.query(
      `SELECT pg_advisory_lock(hashtext('rolodex:ensure-schema'))`,
    );

    await client.query("BEGIN");
    try {
      for (const statement of DDL) {
        await client.query(statement);
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    }

    await client.query(
      `SELECT pg_advisory_unlock(hashtext('rolodex:ensure-schema'))`,
    );
    console.info("[schema] additive schema check complete");
  } finally {
    await client.end().catch(() => undefined);
  }
}

main().catch((err: unknown) => {
  console.error(
    "[schema] failed:",
    err instanceof Error ? err.message : String(err),
  );
  process.exit(1);
});
