CREATE TYPE "standardFlowKind" AS ENUM('subflow', 'flow');--> statement-breakpoint
CREATE TABLE "standardFlowSuppressions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "standardFlowSuppressions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"ownerId" integer NOT NULL,
	"sourceKey" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "standardFlowVersions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "standardFlowVersions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"standardFlowId" integer NOT NULL,
	"version" integer NOT NULL,
	"name" text NOT NULL,
	"definition" json NOT NULL,
	"inputMappings" json DEFAULT '[]' NOT NULL,
	"outputMappings" json DEFAULT '[]' NOT NULL,
	"maxDepth" integer DEFAULT 5 NOT NULL,
	"contentHash" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"publishedBy" integer,
	"publishedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "standardFlows" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "standardFlows_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"key" text NOT NULL UNIQUE,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"kind" "standardFlowKind" DEFAULT 'subflow'::"standardFlowKind" NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "subflows" ADD COLUMN "sourceKey" text;--> statement-breakpoint
ALTER TABLE "subflows" ADD COLUMN "sourceVersion" integer;--> statement-breakpoint
ALTER TABLE "subflows" ADD COLUMN "sourceContentHash" text;--> statement-breakpoint
ALTER TABLE "subflows" ADD COLUMN "customized" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "subflows" ADD COLUMN "dismissedVersion" integer;--> statement-breakpoint
ALTER TABLE "subflows" ADD COLUMN "lastSyncedAt" timestamp with time zone;--> statement-breakpoint
CREATE UNIQUE INDEX "standard_flow_suppressions_owner_key_idx" ON "standardFlowSuppressions" ("ownerId","sourceKey");--> statement-breakpoint
CREATE UNIQUE INDEX "standard_flow_versions_flow_version_idx" ON "standardFlowVersions" ("standardFlowId","version");--> statement-breakpoint
CREATE INDEX "standard_flow_versions_flow_idx" ON "standardFlowVersions" ("standardFlowId");--> statement-breakpoint
CREATE UNIQUE INDEX "subflows_owner_source_key_idx" ON "subflows" ("ownerId","sourceKey") WHERE "sourceKey" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "subflows_source_key_idx" ON "subflows" ("sourceKey");--> statement-breakpoint
ALTER TABLE "standardFlowSuppressions" ADD CONSTRAINT "standardFlowSuppressions_ownerId_users_id_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "standardFlowVersions" ADD CONSTRAINT "standardFlowVersions_standardFlowId_standardFlows_id_fkey" FOREIGN KEY ("standardFlowId") REFERENCES "standardFlows"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "standardFlowVersions" ADD CONSTRAINT "standardFlowVersions_publishedBy_users_id_fkey" FOREIGN KEY ("publishedBy") REFERENCES "users"("id") ON DELETE SET NULL;