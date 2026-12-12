ALTER TABLE "traceEvents" DROP CONSTRAINT "traceEvents_attemptId_stepAttempts_id_fkey";--> statement-breakpoint
DROP TABLE "stepAttempts";--> statement-breakpoint
DROP TABLE "traceEvents";--> statement-breakpoint
ALTER TABLE "runs" DROP COLUMN "startTaskSnapshot";--> statement-breakpoint
ALTER TABLE "userSettings" DROP COLUMN "autoImprovement";--> statement-breakpoint
DROP TYPE "attemptKind";--> statement-breakpoint
DROP TYPE "attemptStatus";