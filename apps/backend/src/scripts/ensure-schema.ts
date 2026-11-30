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
  `CREATE INDEX IF NOT EXISTS "file_entries_owner_idx" ON "fileEntries" ("ownerId")`,

  `ALTER TABLE "userSettings" ADD COLUMN IF NOT EXISTS "rootFolderId" integer`,
  `CREATE INDEX IF NOT EXISTS "user_settings_root_folder_idx" ON "userSettings" ("rootFolderId")`,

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
  `DO $$ BEGIN
     IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'userSettings_rootFolderId_fileEntries_id_fk') THEN
       ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_rootFolderId_fileEntries_id_fk"
         FOREIGN KEY ("rootFolderId") REFERENCES "fileEntries"("id") ON DELETE SET NULL;
     END IF;
   END $$`,

  // Seed the earliest account as admin when the installation has none.
  `UPDATE "users" SET "isAdmin" = true
   WHERE "id" = (SELECT MIN("id") FROM "users")
     AND NOT EXISTS (SELECT 1 FROM "users" WHERE "isAdmin" = true)`,

  // Roots moved from a global `fileEntries.isRoot` flag to a per-user
  // `userSettings.rootFolderId`. Preserve the old installation-wide choice by
  // giving it to every account that has not selected a root yet, then drop the
  // retired column so clearing a root is not undone on the next restart. Fresh
  // databases never create the column and skip this block.
  `DO $$ BEGIN
     IF EXISTS (
       SELECT 1 FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = 'fileEntries'
         AND column_name = 'isRoot'
     ) THEN
       WITH legacy AS (
         SELECT "id" FROM "fileEntries"
         WHERE "isRoot" = true AND "deletedAt" IS NULL
         ORDER BY "id"
         LIMIT 1
       )
       INSERT INTO "userSettings" ("userId", "rootFolderId")
       SELECT users."id", legacy."id"
       FROM "users" CROSS JOIN legacy
       ON CONFLICT ("userId") DO UPDATE
       SET "rootFolderId" = EXCLUDED."rootFolderId"
       WHERE "userSettings"."rootFolderId" IS NULL;

       ALTER TABLE "fileEntries" DROP COLUMN "isRoot";
     END IF;
   END $$`,

  // A soft-deleted folder no longer exists for root purposes.
  `UPDATE "userSettings" SET "rootFolderId" = NULL
   WHERE "rootFolderId" IN (
     SELECT "id" FROM "fileEntries" WHERE "deletedAt" IS NOT NULL
   )`,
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
