CREATE TABLE "subflows" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "subflows_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"ownerId" integer NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"definition" json NOT NULL,
	"inputMappings" json DEFAULT '[]' NOT NULL,
	"outputMappings" json DEFAULT '[]' NOT NULL,
	"maxDepth" integer DEFAULT 5 NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "subflows_owner_key_idx" ON "subflows" ("ownerId","key");--> statement-breakpoint
CREATE INDEX "subflows_owner_idx" ON "subflows" ("ownerId");--> statement-breakpoint
ALTER TABLE "subflows" ADD CONSTRAINT "subflows_ownerId_users_id_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE;