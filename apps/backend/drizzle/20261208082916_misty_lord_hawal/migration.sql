CREATE TABLE "categories" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "categories_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"ownerId" integer NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "todos" ADD COLUMN "categoryId" integer;--> statement-breakpoint
CREATE UNIQUE INDEX "categories_owner_name_idx" ON "categories" ("ownerId",lower("name"));--> statement-breakpoint
CREATE INDEX "categories_owner_idx" ON "categories" ("ownerId");--> statement-breakpoint
CREATE INDEX "todos_category_idx" ON "todos" ("categoryId");--> statement-breakpoint
ALTER TABLE "categories" ADD CONSTRAINT "categories_ownerId_users_id_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "todos" ADD CONSTRAINT "todos_categoryId_categories_id_fkey" FOREIGN KEY ("categoryId") REFERENCES "categories"("id") ON DELETE SET NULL;