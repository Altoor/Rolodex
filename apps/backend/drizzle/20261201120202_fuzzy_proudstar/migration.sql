DROP INDEX "subflows_owner_key_idx";--> statement-breakpoint
-- Subflows are now shared, so keys must be globally unique. Existing
-- cross-owner duplicates get a stable suffix before the unique index lands.
UPDATE "subflows" AS s
SET "key" = s."key" || '-dup-' || s."id"::text
FROM (
	SELECT "id", "key", ROW_NUMBER() OVER (PARTITION BY "key" ORDER BY "id") AS rn
	FROM "subflows"
) AS d
WHERE s."id" = d."id" AND d.rn > 1;--> statement-breakpoint
CREATE UNIQUE INDEX "subflows_key_idx" ON "subflows" ("key");