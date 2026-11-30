-- Standard flow catalog, immutable versions, per-user provenance, and the
-- tombstones that keep deleted standard flows from being recreated.
CREATE TYPE "standardFlowKind" AS ENUM ('subflow', 'flow');

CREATE TABLE "standardFlows" (
  "id" SERIAL PRIMARY KEY,
  "key" TEXT NOT NULL UNIQUE,
  "name" TEXT NOT NULL,
  "description" TEXT NOT NULL DEFAULT '',
  "kind" "standardFlowKind" NOT NULL DEFAULT 'subflow',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "standardFlowVersions" (
  "id" SERIAL PRIMARY KEY,
  "standardFlowId" INTEGER NOT NULL REFERENCES "standardFlows"("id") ON DELETE CASCADE,
  "version" INTEGER NOT NULL,
  "name" TEXT NOT NULL,
  "definition" JSONB NOT NULL,
  "inputMappings" JSONB NOT NULL DEFAULT '[]'::json,
  "outputMappings" JSONB NOT NULL DEFAULT '[]'::json,
  "maxDepth" INTEGER NOT NULL DEFAULT 5,
  "contentHash" TEXT NOT NULL,
  "notes" TEXT NOT NULL DEFAULT '',
  "publishedBy" INTEGER REFERENCES "users"("id") ON DELETE SET NULL,
  "publishedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX "standard_flow_versions_flow_version_idx"
  ON "standardFlowVersions" ("standardFlowId", "version");
CREATE INDEX "standard_flow_versions_flow_idx"
  ON "standardFlowVersions" ("standardFlowId");

ALTER TABLE "subflows" ADD COLUMN "sourceKey" TEXT;
ALTER TABLE "subflows" ADD COLUMN "sourceVersion" INTEGER;
ALTER TABLE "subflows" ADD COLUMN "sourceContentHash" TEXT;
ALTER TABLE "subflows" ADD COLUMN "customized" boolean NOT NULL DEFAULT false;
ALTER TABLE "subflows" ADD COLUMN "dismissedVersion" INTEGER;
ALTER TABLE "subflows" ADD COLUMN "lastSyncedAt" TIMESTAMPTZ;

-- Each user has at most one live copy of a standard flow.
CREATE UNIQUE INDEX "subflows_owner_source_key_idx"
  ON "subflows" ("ownerId", "sourceKey")
  WHERE "sourceKey" IS NOT NULL;
CREATE INDEX "subflows_source_key_idx" ON "subflows" ("sourceKey");

CREATE TABLE "standardFlowSuppressions" (
  "id" SERIAL PRIMARY KEY,
  "ownerId" INTEGER NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "sourceKey" TEXT NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX "standard_flow_suppressions_owner_key_idx"
  ON "standardFlowSuppressions" ("ownerId", "sourceKey");
