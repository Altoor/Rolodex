-- Offline evaluation harness: golden-dataset runs, per-case results, and
-- per-version scores. These tables are never read by the runtime task queue.
-- Kept idempotent because ensure-schema.ts and this migration may both run.

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'evalTargetKind') THEN
    CREATE TYPE "evalTargetKind" AS ENUM ('prompt', 'decision', 'flow');
  END IF;
END $$;--> statement-breakpoint

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'evalRunStatus') THEN
    CREATE TYPE "evalRunStatus" AS ENUM ('running', 'completed', 'failed');
  END IF;
END $$;--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "evalRuns" (
  "id" SERIAL PRIMARY KEY,
  "dataset" TEXT NOT NULL,
  "targetKind" "evalTargetKind" NOT NULL,
  "targetKey" TEXT NOT NULL,
  "targetVersion" INTEGER,
  "generationModel" TEXT NOT NULL,
  "judgeModel" TEXT NOT NULL,
  "metricProvider" TEXT NOT NULL DEFAULT 'native',
  "status" "evalRunStatus" NOT NULL DEFAULT 'running',
  "summary" JSONB,
  "error" TEXT,
  "startedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "finishedAt" TIMESTAMPTZ
);--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "eval_runs_target_idx"
  ON "evalRuns" ("targetKind", "targetKey", "startedAt");--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "eval_runs_dataset_idx" ON "evalRuns" ("dataset");--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "evalCaseResults" (
  "id" SERIAL PRIMARY KEY,
  "runId" INTEGER NOT NULL REFERENCES "evalRuns"("id") ON DELETE CASCADE,
  "caseId" TEXT NOT NULL,
  "caseName" TEXT NOT NULL DEFAULT '',
  "passed" BOOLEAN NOT NULL DEFAULT false,
  "metrics" JSONB NOT NULL DEFAULT '[]'::json,
  "actual" JSONB,
  "expected" JSONB,
  "error" TEXT,
  "latencyMs" INTEGER,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "eval_case_results_run_idx"
  ON "evalCaseResults" ("runId");--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "eval_case_results_run_case_idx"
  ON "evalCaseResults" ("runId", "caseId");--> statement-breakpoint

CREATE TABLE IF NOT EXISTS "evalVersionScores" (
  "id" SERIAL PRIMARY KEY,
  "targetKind" "evalTargetKind" NOT NULL,
  "targetKey" TEXT NOT NULL,
  "targetVersion" INTEGER,
  "dataset" TEXT NOT NULL,
  "metricProvider" TEXT NOT NULL DEFAULT 'native',
  "judgeModel" TEXT NOT NULL,
  "generationModel" TEXT NOT NULL,
  "runId" INTEGER REFERENCES "evalRuns"("id") ON DELETE SET NULL,
  "scores" JSONB NOT NULL DEFAULT '{}'::json,
  "overallScore" REAL NOT NULL DEFAULT 0,
  "caseCount" INTEGER NOT NULL DEFAULT 0,
  "passedCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);--> statement-breakpoint

CREATE INDEX IF NOT EXISTS "eval_version_scores_target_idx"
  ON "evalVersionScores" ("targetKind", "targetKey", "targetVersion", "dataset", "createdAt");
