CREATE TYPE "evalRunStatus" AS ENUM('running', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "evalTargetKind" AS ENUM('prompt', 'decision', 'flow');--> statement-breakpoint
CREATE TABLE "evalCaseResults" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "evalCaseResults_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"runId" integer NOT NULL,
	"caseId" text NOT NULL,
	"caseName" text DEFAULT '' NOT NULL,
	"passed" boolean DEFAULT false NOT NULL,
	"metrics" json DEFAULT '[]' NOT NULL,
	"actual" json,
	"expected" json,
	"error" text,
	"latencyMs" integer,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "evalRuns" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "evalRuns_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"dataset" text NOT NULL,
	"targetKind" "evalTargetKind" NOT NULL,
	"targetKey" text NOT NULL,
	"targetVersion" integer,
	"generationModel" text NOT NULL,
	"judgeModel" text NOT NULL,
	"metricProvider" text DEFAULT 'native' NOT NULL,
	"status" "evalRunStatus" DEFAULT 'running'::"evalRunStatus" NOT NULL,
	"summary" json,
	"error" text,
	"startedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"finishedAt" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "evalVersionScores" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "evalVersionScores_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"targetKind" "evalTargetKind" NOT NULL,
	"targetKey" text NOT NULL,
	"targetVersion" integer,
	"dataset" text NOT NULL,
	"metricProvider" text DEFAULT 'native' NOT NULL,
	"judgeModel" text NOT NULL,
	"generationModel" text NOT NULL,
	"runId" integer,
	"scores" json DEFAULT '{}' NOT NULL,
	"overallScore" real DEFAULT 0 NOT NULL,
	"caseCount" integer DEFAULT 0 NOT NULL,
	"passedCount" integer DEFAULT 0 NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "eval_case_results_run_idx" ON "evalCaseResults" ("runId");--> statement-breakpoint
CREATE UNIQUE INDEX "eval_case_results_run_case_idx" ON "evalCaseResults" ("runId","caseId");--> statement-breakpoint
CREATE INDEX "eval_runs_target_idx" ON "evalRuns" ("targetKind","targetKey","startedAt");--> statement-breakpoint
CREATE INDEX "eval_runs_dataset_idx" ON "evalRuns" ("dataset");--> statement-breakpoint
CREATE INDEX "eval_version_scores_target_idx" ON "evalVersionScores" ("targetKind","targetKey","targetVersion","dataset","createdAt");--> statement-breakpoint
ALTER TABLE "evalCaseResults" ADD CONSTRAINT "evalCaseResults_runId_evalRuns_id_fkey" FOREIGN KEY ("runId") REFERENCES "evalRuns"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "evalVersionScores" ADD CONSTRAINT "evalVersionScores_runId_evalRuns_id_fkey" FOREIGN KEY ("runId") REFERENCES "evalRuns"("id") ON DELETE SET NULL;