-- Review fixes: admin role, file privacy/root columns, model defaults.
-- Kept idempotent because the container bootstrap (ensure-schema.ts) and this
-- migration may both run against an installation created by older pushes.

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "isAdmin" boolean NOT NULL DEFAULT false;--> statement-breakpoint

ALTER TABLE "fileEntries" ADD COLUMN IF NOT EXISTS "ownerId" integer;--> statement-breakpoint
ALTER TABLE "fileEntries" ADD COLUMN IF NOT EXISTS "isPrivate" boolean NOT NULL DEFAULT false;--> statement-breakpoint
ALTER TABLE "fileEntries" ADD COLUMN IF NOT EXISTS "isRoot" boolean NOT NULL DEFAULT false;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "file_entries_owner_idx" ON "fileEntries" ("ownerId");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "file_entries_private_root_idx" ON "fileEntries" ("isPrivate", "isRoot");--> statement-breakpoint

ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultModelName" text;--> statement-breakpoint
ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultDecisionModelName" text;--> statement-breakpoint
ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultVisionModelName" text;--> statement-breakpoint
ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultOcrModelName" text;--> statement-breakpoint
ALTER TABLE "userSettings" ADD COLUMN IF NOT EXISTS "defaultOcrModelName" text;--> statement-breakpoint

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fileEntries_ownerId_users_id_fk') THEN
    ALTER TABLE "fileEntries" ADD CONSTRAINT "fileEntries_ownerId_users_id_fk"
      FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL;
  END IF;
END $$;--> statement-breakpoint

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appSettings_defaultModelName_models_name_fkey') THEN
    ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultModelName_models_name_fkey"
      FOREIGN KEY ("defaultModelName") REFERENCES "models"("name") ON DELETE SET NULL;
  END IF;
END $$;--> statement-breakpoint

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appSettings_defaultDecisionModelName_models_name_fkey') THEN
    ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultDecisionModelName_models_name_fkey"
      FOREIGN KEY ("defaultDecisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;
  END IF;
END $$;--> statement-breakpoint

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appSettings_defaultVisionModelName_models_name_fkey') THEN
    ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultVisionModelName_models_name_fkey"
      FOREIGN KEY ("defaultVisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;
  END IF;
END $$;--> statement-breakpoint

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'appSettings_defaultOcrModelName_models_name_fkey') THEN
    ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultOcrModelName_models_name_fkey"
      FOREIGN KEY ("defaultOcrModelName") REFERENCES "models"("name") ON DELETE SET NULL;
  END IF;
END $$;--> statement-breakpoint

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'userSettings_defaultOcrModelName_models_name_fkey') THEN
    ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_defaultOcrModelName_models_name_fkey"
      FOREIGN KEY ("defaultOcrModelName") REFERENCES "models"("name") ON DELETE SET NULL;
  END IF;
END $$;--> statement-breakpoint

UPDATE "users" SET "isAdmin" = true
WHERE "id" = (SELECT MIN("id") FROM "users")
  AND NOT EXISTS (SELECT 1 FROM "users" WHERE "isAdmin" = true);--> statement-breakpoint

UPDATE "fileEntries" SET "isRoot" = false WHERE "isRoot" = true AND "isPrivate" = true;--> statement-breakpoint

WITH ranked AS (
  SELECT "id", row_number() OVER (ORDER BY "id") AS rn
  FROM "fileEntries"
  WHERE "isRoot" = true AND "deletedAt" IS NULL
)
UPDATE "fileEntries" SET "isRoot" = false
WHERE "id" IN (SELECT "id" FROM ranked WHERE rn > 1);
