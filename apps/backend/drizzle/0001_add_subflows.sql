-- Add subflows table for reusable subflow encapsulation
CREATE TABLE "subflows" (
  "id" SERIAL PRIMARY KEY,
  "ownerId" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "key" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "version" INTEGER NOT NULL DEFAULT 1,
  "definition" JSONB NOT NULL,
  "inputMappings" JSONB NOT NULL DEFAULT '[]'::json,
  "outputMappings" JSONB NOT NULL DEFAULT '[]'::json,
  "maxDepth" INTEGER NOT NULL DEFAULT 5,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Unique constraint on (ownerId, key) to ensure key uniqueness per user
CREATE UNIQUE INDEX "subflows_owner_key_idx" ON "subflows" ("ownerId", "key");
CREATE INDEX "subflows_owner_idx" ON "subflows" ("ownerId");
