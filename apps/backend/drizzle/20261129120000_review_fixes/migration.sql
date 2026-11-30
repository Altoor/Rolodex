-- Review fixes: admin role, file privacy, per-user root folders, model defaults.
-- Kept idempotent because the container bootstrap (ensure-schema.ts) and this
-- migration may both run against an installation created by older pushes.

ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "isAdmin" boolean NOT NULL DEFAULT false;--> statement-breakpoint

ALTER TABLE "fileEntries" ADD COLUMN IF NOT EXISTS "ownerId" integer;--> statement-breakpoint
ALTER TABLE "fileEntries" ADD COLUMN IF NOT EXISTS "isPrivate" boolean NOT NULL DEFAULT false;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "file_entries_owner_idx" ON "fileEntries" ("ownerId");--> statement-breakpoint

ALTER TABLE "userSettings" ADD COLUMN IF NOT EXISTS "rootFolderId" integer;--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "user_settings_root_folder_idx" ON "userSettings" ("rootFolderId");--> statement-breakpoint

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

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'userSettings_rootFolderId_fileEntries_id_fk') THEN
    ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_rootFolderId_fileEntries_id_fk"
      FOREIGN KEY ("rootFolderId") REFERENCES "fileEntries"("id") ON DELETE SET NULL;
  END IF;
END $$;--> statement-breakpoint

UPDATE "users" SET "isAdmin" = true
WHERE "id" = (SELECT MIN("id") FROM "users")
  AND NOT EXISTS (SELECT 1 FROM "users" WHERE "isAdmin" = true);--> statement-breakpoint

-- Preserve an existing global root for every account that has no personal root
-- yet, then retire the global column so clearing a root is not undone on the
-- next startup. Fresh databases skip this because the legacy column is absent.
DO $$ BEGIN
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
END $$;--> statement-breakpoint

UPDATE "userSettings" SET "rootFolderId" = NULL
WHERE "rootFolderId" IN (
  SELECT "id" FROM "fileEntries" WHERE "deletedAt" IS NOT NULL
);
