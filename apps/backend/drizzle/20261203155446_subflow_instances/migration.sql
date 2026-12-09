CREATE TYPE "subflowBoundaryRole" AS ENUM('entry', 'exit');--> statement-breakpoint
CREATE TABLE "subflowInstances" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "subflowInstances_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"subflowId" integer NOT NULL,
	"name" text NOT NULL,
	"positionX" real DEFAULT 0 NOT NULL,
	"positionY" real DEFAULT 0 NOT NULL,
	"entryTaskId" integer NOT NULL,
	"entryTemplateTaskId" integer NOT NULL,
	"exits" json DEFAULT '[]' NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "queuedTasks" ADD COLUMN "subflowInstanceId" integer;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "subflowInstanceId" integer;--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "subflowBoundaryRole" "subflowBoundaryRole";--> statement-breakpoint
ALTER TABLE "tasks" ADD COLUMN "subflowBoundaryExitId" text;--> statement-breakpoint
CREATE INDEX "subflow_instances_subflow_idx" ON "subflowInstances" ("subflowId");--> statement-breakpoint
CREATE INDEX "subflow_instances_entry_task_idx" ON "subflowInstances" ("entryTaskId");--> statement-breakpoint
ALTER TABLE "subflowInstances" ADD CONSTRAINT "subflowInstances_subflowId_subflows_id_fkey" FOREIGN KEY ("subflowId") REFERENCES "subflows"("id") ON DELETE CASCADE;