-- Remove boundary/queued rows left behind before the foreign keys existed.
DELETE FROM "tasks" WHERE "subflowInstanceId" IS NOT NULL AND "subflowInstanceId" NOT IN (SELECT "id" FROM "subflowInstances");--> statement-breakpoint
DELETE FROM "queuedTasks" WHERE "subflowInstanceId" IS NOT NULL AND "subflowInstanceId" NOT IN (SELECT "id" FROM "subflowInstances");--> statement-breakpoint
DROP INDEX "standard_flow_versions_flow_idx";--> statement-breakpoint
ALTER TABLE "standardFlowSuppressions" ALTER COLUMN "ownerId" DROP NOT NULL;--> statement-breakpoint
CREATE INDEX "standard_flow_suppressions_owner_idx" ON "standardFlowSuppressions" ("ownerId");--> statement-breakpoint
CREATE INDEX "standard_flow_versions_published_by_idx" ON "standardFlowVersions" ("publishedBy");--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_subflowInstanceId_subflowInstances_id_fkey" FOREIGN KEY ("subflowInstanceId") REFERENCES "subflowInstances"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "queuedTasks" ADD CONSTRAINT "queuedTasks_subflowInstanceId_subflowInstances_id_fkey" FOREIGN KEY ("subflowInstanceId") REFERENCES "subflowInstances"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "standardFlowSuppressions" DROP CONSTRAINT "standardFlowSuppressions_ownerId_users_id_fkey", ADD CONSTRAINT "standardFlowSuppressions_ownerId_users_id_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL;