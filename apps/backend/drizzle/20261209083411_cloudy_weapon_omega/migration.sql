CREATE TABLE "todo_categories" (
	"todo_id" integer,
	"category_id" integer,
	CONSTRAINT "todo_categories_pkey" PRIMARY KEY("todo_id","category_id")
);
--> statement-breakpoint
-- Preserve the single category that earlier todos may already have.
INSERT INTO "todo_categories" ("todo_id", "category_id")
SELECT "id", "categoryId" FROM "todos" WHERE "categoryId" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "todos" DROP CONSTRAINT "todos_categoryId_categories_id_fkey";--> statement-breakpoint
DROP INDEX "todos_category_idx";--> statement-breakpoint
ALTER TABLE "todos" DROP COLUMN "categoryId";--> statement-breakpoint
CREATE INDEX "todo_categories_category_idx" ON "todo_categories" ("category_id");--> statement-breakpoint
ALTER TABLE "todo_categories" ADD CONSTRAINT "todo_categories_todo_id_todos_id_fkey" FOREIGN KEY ("todo_id") REFERENCES "todos"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "todo_categories" ADD CONSTRAINT "todo_categories_category_id_categories_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE CASCADE;