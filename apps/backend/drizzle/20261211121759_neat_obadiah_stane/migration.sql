CREATE TYPE "evaluationAutoRunFrequency" AS ENUM('hourly', 'daily', 'weekly');--> statement-breakpoint
CREATE TABLE "evaluations" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "evaluations_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"authorId" integer NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"targetKind" "evalTargetKind" NOT NULL,
	"targetKey" text NOT NULL,
	"targetName" text DEFAULT '' NOT NULL,
	"targetVersion" integer,
	"state" text DEFAULT '' NOT NULL,
	"toolConfig" json,
	"fileIds" integer[] DEFAULT '{}'::integer[] NOT NULL,
	"expected" json DEFAULT '{}' NOT NULL,
	"generationModel" text DEFAULT '' NOT NULL,
	"decisionModel" text DEFAULT '' NOT NULL,
	"judgeModel" text DEFAULT '' NOT NULL,
	"passThreshold" real DEFAULT 0.5 NOT NULL,
	"autoRunEnabled" boolean DEFAULT false NOT NULL,
	"autoRunFrequency" "evaluationAutoRunFrequency" DEFAULT 'daily'::"evaluationAutoRunFrequency" NOT NULL,
	"autoRunHour" integer DEFAULT 3 NOT NULL,
	"autoRunWeekday" integer DEFAULT 1 NOT NULL,
	"autoRunNextAt" timestamp with time zone,
	"lastRunId" integer,
	"lastRunAt" timestamp with time zone,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "evalRuns" ADD COLUMN "evaluationId" integer;--> statement-breakpoint
CREATE INDEX "eval_runs_evaluation_idx" ON "evalRuns" ("evaluationId","startedAt");--> statement-breakpoint
CREATE INDEX "evaluations_author_idx" ON "evaluations" ("authorId","updatedAt");--> statement-breakpoint
CREATE INDEX "evaluations_due_idx" ON "evaluations" ("autoRunNextAt") WHERE "autoRunEnabled" = true;--> statement-breakpoint
ALTER TABLE "evalRuns" ADD CONSTRAINT "evalRuns_evaluationId_evaluations_id_fkey" FOREIGN KEY ("evaluationId") REFERENCES "evaluations"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "evaluations" ADD CONSTRAINT "evaluations_authorId_users_id_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE;