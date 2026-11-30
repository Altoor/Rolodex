CREATE TYPE "TaskType" AS ENUM('decision', 'textPrompt', 'tool', 'userDecision');--> statement-breakpoint
CREATE TYPE "attemptKind" AS ENUM('initial', 'revision', 'replay');--> statement-breakpoint
CREATE TYPE "attemptStatus" AS ENUM('running', 'succeeded', 'failed', 'cancelled', 'committed');--> statement-breakpoint
CREATE TYPE "decisionType" AS ENUM('choice', 'noul', 'score');--> statement-breakpoint
CREATE TYPE "fileEntryKind" AS ENUM('file', 'folder');--> statement-breakpoint
CREATE TYPE "fileType" AS ENUM('image', 'text', 'plaintext', 'audio', 'video', 'other');--> statement-breakpoint
CREATE TYPE "queuedTaskStatus" AS ENUM('queued', 'running', 'awaiting_input', 'waiting', 'completed', 'failed');--> statement-breakpoint
CREATE TYPE "runMode" AS ENUM('standard', 'assisted');--> statement-breakpoint
CREATE TYPE "runStatus" AS ENUM('running', 'awaiting_step_review', 'awaiting_decision_review', 'awaiting_user_choice', 'completed', 'cancelled', 'failed');--> statement-breakpoint
CREATE TYPE "ToolOutputType" AS ENUM('normal', 'foreach');--> statement-breakpoint
CREATE TYPE "transcriberBackend" AS ENUM('whisper_cpp', 'faster_whisper');--> statement-breakpoint
CREATE TYPE "userDecisionOptionKind" AS ENUM('static', 'dynamic');--> statement-breakpoint
CREATE TYPE "userDecisionType" AS ENUM('yesNo', 'list', 'dropdown');--> statement-breakpoint
CREATE TABLE "apiEndpoints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"userId" integer NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"slug" text NOT NULL UNIQUE,
	"taskId" integer NOT NULL,
	"keyHash" text NOT NULL,
	"keyPrefix" text NOT NULL,
	"keyLastFour" text NOT NULL,
	"stateField" text,
	"enabled" boolean DEFAULT true NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "apiRequests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"endpointId" uuid NOT NULL,
	"userId" integer NOT NULL,
	"runId" uuid NOT NULL UNIQUE,
	"state" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "appSettings" (
	"id" integer PRIMARY KEY DEFAULT 1,
	"ollamaBaseUrl" text DEFAULT '' NOT NULL,
	"transcriberBackend" "transcriberBackend" DEFAULT 'faster_whisper'::"transcriberBackend" NOT NULL,
	"whisperApiUrl" text DEFAULT '' NOT NULL,
	"whisperModel" text,
	"maxParallelTasks" integer DEFAULT 5 NOT NULL,
	"ollamaKeepAlive" text,
	"preloadModels" boolean DEFAULT true NOT NULL,
	"warmModelsOnStartup" boolean DEFAULT false NOT NULL,
	"defaultModelName" text,
	"defaultDecisionModelName" text,
	"defaultVisionModelName" text,
	"defaultOcrModelName" text,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "decisions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "decisions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"type" "decisionType" DEFAULT 'choice'::"decisionType" NOT NULL,
	"decisionPremise" text NOT NULL,
	"instruction" text NOT NULL,
	"options" text[],
	"optionDescriptions" text[],
	"authorId" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fileEntries" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "fileEntries_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"parentId" integer,
	"kind" "fileEntryKind" NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"relativePath" text NOT NULL,
	"ownerId" integer,
	"isPrivate" boolean DEFAULT false NOT NULL,
	"fileType" "fileType",
	"mimeType" text,
	"size" bigint,
	"contentHash" text,
	"filesystemModifiedAt" timestamp with time zone,
	"lastEditedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL,
	"deletedAt" timestamp with time zone,
	"embedding" vector(768)
);
--> statement-breakpoint
CREATE TABLE "models" (
	"name" text PRIMARY KEY UNIQUE,
	"description" text,
	"pulled" boolean DEFAULT false NOT NULL,
	"modified_at" date,
	"model" text,
	"size" bigint,
	"digest" text,
	"details" json,
	"expires_at" date,
	"size_vram" bigint,
	"capabilities" text[]
);
--> statement-breakpoint
CREATE TABLE "queuedTasks" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "queuedTasks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"taskId" integer NOT NULL,
	"state" text NOT NULL,
	"toolState" json DEFAULT '[]' NOT NULL,
	"parentQueuedTaskId" integer,
	"forkGroupId" uuid,
	"forkIndex" integer,
	"isJoin" boolean DEFAULT false NOT NULL,
	"depth" integer DEFAULT 0 NOT NULL,
	"status" "queuedTaskStatus" DEFAULT 'queued'::"queuedTaskStatus" NOT NULL,
	"runId" uuid DEFAULT gen_random_uuid() NOT NULL,
	"result" json,
	"pendingChoice" json,
	"queued_at" timestamp with time zone DEFAULT now() NOT NULL,
	"queued_by" integer NOT NULL,
	"model" text,
	"decisionModel" text
);
--> statement-breakpoint
CREATE TABLE "runs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"userId" integer NOT NULL,
	"mode" "runMode" DEFAULT 'standard'::"runMode" NOT NULL,
	"status" "runStatus" DEFAULT 'running'::"runStatus" NOT NULL,
	"state" text NOT NULL,
	"startTaskId" integer,
	"startTaskSnapshot" json,
	"parentRunId" uuid,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "standardApiKeys" (
	"userId" integer PRIMARY KEY,
	"keyHash" text NOT NULL UNIQUE,
	"keyPrefix" text NOT NULL,
	"keyLastFour" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stepAttempts" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "stepAttempts_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"queuedTaskId" integer NOT NULL,
	"runId" uuid NOT NULL,
	"attemptNumber" integer NOT NULL,
	"kind" "attemptKind" DEFAULT 'initial'::"attemptKind" NOT NULL,
	"status" "attemptStatus" DEFAULT 'running'::"attemptStatus" NOT NULL,
	"taskSnapshot" json NOT NULL,
	"beforeState" text NOT NULL,
	"beforeToolState" json DEFAULT '[]' NOT NULL,
	"afterState" text,
	"afterToolState" json,
	"result" json,
	"effectJournal" json,
	"revision" json,
	"review" json,
	"workspaceKey" text,
	"cause" text,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL,
	"finishedAt" timestamp with time zone,
	"committedAt" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "taskResults" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "taskResults_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"taskId" integer NOT NULL,
	"type" "decisionType" DEFAULT 'choice'::"decisionType" NOT NULL,
	"option" text,
	"scoreThreshold" real,
	"probabilityThreshold" real,
	"confidenceThreshold" real,
	"resultTaskId" integer,
	"appendState" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "tasks_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"type" "TaskType" DEFAULT 'decision'::"TaskType" NOT NULL,
	"decisionId" integer,
	"fallbackTaskId" integer,
	"toolKey" text,
	"toolConfig" json,
	"toolOutputType" "ToolOutputType" DEFAULT 'normal'::"ToolOutputType" NOT NULL,
	"onTrueTaskId" integer,
	"onFalseTaskId" integer,
	"joinTaskId" integer,
	"model" text,
	"decisionModel" text,
	"decisionStateConfig" json,
	"forceUserDecideIfNoMatch" boolean DEFAULT true NOT NULL,
	"userDecisionType" "userDecisionType" DEFAULT 'list'::"userDecisionType" NOT NULL,
	"userDecisionConfig" json,
	"canRunInParallel" boolean DEFAULT true NOT NULL,
	"prioritize" boolean DEFAULT false NOT NULL,
	"isDraft" boolean DEFAULT false NOT NULL,
	"draftOwnerId" integer
);
--> statement-breakpoint
CREATE TABLE "todos" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "todos_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"description" text NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"do_by_date" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"archived_at" timestamp with time zone,
	"author_id" integer NOT NULL,
	"actor_id" integer NOT NULL,
	"descriptionEmbedding" vector(768)
);
--> statement-breakpoint
CREATE TABLE "traceEvents" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "traceEvents_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"runId" uuid NOT NULL,
	"attemptId" integer,
	"sequence" integer NOT NULL,
	"kind" text NOT NULL,
	"payload" json,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "userDecisionOptions" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "userDecisionOptions_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"taskId" integer NOT NULL,
	"kind" "userDecisionOptionKind" DEFAULT 'static'::"userDecisionOptionKind" NOT NULL,
	"label" text,
	"description" text,
	"value" text,
	"selector" json,
	"labelPath" text,
	"descriptionPath" text,
	"valuePath" text,
	"resultTaskId" integer,
	"appendState" boolean DEFAULT false NOT NULL,
	"sortOrder" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "userSettings" (
	"userId" integer PRIMARY KEY,
	"rootFolderId" integer,
	"defaultTaskId" integer,
	"autoImprovement" boolean DEFAULT false NOT NULL,
	"defaultModelName" text,
	"defaultDecisionModelName" text,
	"defaultVisionModelName" text,
	"defaultOcrModelName" text,
	"updatedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "users_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"hashedPassword" text NOT NULL,
	"isAdmin" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE INDEX "api_endpoints_user_idx" ON "apiEndpoints" ("userId");--> statement-breakpoint
CREATE UNIQUE INDEX "api_endpoints_key_hash_idx" ON "apiEndpoints" ("keyHash");--> statement-breakpoint
CREATE INDEX "api_requests_endpoint_idx" ON "apiRequests" ("endpointId");--> statement-breakpoint
CREATE INDEX "api_requests_user_idx" ON "apiRequests" ("userId");--> statement-breakpoint
CREATE UNIQUE INDEX "file_entries_path_live_idx" ON "fileEntries" ("relativePath") WHERE "deletedAt" IS NULL;--> statement-breakpoint
CREATE INDEX "file_entries_parent_idx" ON "fileEntries" ("parentId");--> statement-breakpoint
CREATE INDEX "file_entries_owner_idx" ON "fileEntries" ("ownerId");--> statement-breakpoint
CREATE INDEX "file_entries_embedding_idx" ON "fileEntries" USING hnsw ("embedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "queued_tasks_fork_group_idx" ON "queuedTasks" ("forkGroupId");--> statement-breakpoint
CREATE INDEX "runs_status_user_idx" ON "runs" ("status","userId");--> statement-breakpoint
CREATE INDEX "runs_mode_idx" ON "runs" ("mode");--> statement-breakpoint
CREATE UNIQUE INDEX "step_attempts_step_number_idx" ON "stepAttempts" ("queuedTaskId","attemptNumber");--> statement-breakpoint
CREATE INDEX "step_attempts_run_idx" ON "stepAttempts" ("runId");--> statement-breakpoint
CREATE INDEX "todos_description_embedding_idx" ON "todos" USING hnsw ("descriptionEmbedding" vector_cosine_ops);--> statement-breakpoint
CREATE INDEX "trace_events_run_sequence_idx" ON "traceEvents" ("runId","sequence");--> statement-breakpoint
CREATE INDEX "trace_events_attempt_idx" ON "traceEvents" ("attemptId");--> statement-breakpoint
CREATE INDEX "user_settings_root_folder_idx" ON "userSettings" ("rootFolderId");--> statement-breakpoint
ALTER TABLE "apiEndpoints" ADD CONSTRAINT "apiEndpoints_userId_users_id_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "apiEndpoints" ADD CONSTRAINT "apiEndpoints_taskId_tasks_id_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "apiRequests" ADD CONSTRAINT "apiRequests_endpointId_apiEndpoints_id_fkey" FOREIGN KEY ("endpointId") REFERENCES "apiEndpoints"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "apiRequests" ADD CONSTRAINT "apiRequests_userId_users_id_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "apiRequests" ADD CONSTRAINT "apiRequests_runId_runs_id_fkey" FOREIGN KEY ("runId") REFERENCES "runs"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultModelName_models_name_fkey" FOREIGN KEY ("defaultModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultDecisionModelName_models_name_fkey" FOREIGN KEY ("defaultDecisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultVisionModelName_models_name_fkey" FOREIGN KEY ("defaultVisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultOcrModelName_models_name_fkey" FOREIGN KEY ("defaultOcrModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "fileEntries" ADD CONSTRAINT "fileEntries_parentId_fileEntries_id_fkey" FOREIGN KEY ("parentId") REFERENCES "fileEntries"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "fileEntries" ADD CONSTRAINT "fileEntries_ownerId_users_id_fkey" FOREIGN KEY ("ownerId") REFERENCES "users"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "runs" ADD CONSTRAINT "runs_userId_users_id_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "standardApiKeys" ADD CONSTRAINT "standardApiKeys_userId_users_id_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "stepAttempts" ADD CONSTRAINT "stepAttempts_queuedTaskId_queuedTasks_id_fkey" FOREIGN KEY ("queuedTaskId") REFERENCES "queuedTasks"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "stepAttempts" ADD CONSTRAINT "stepAttempts_runId_runs_id_fkey" FOREIGN KEY ("runId") REFERENCES "runs"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "traceEvents" ADD CONSTRAINT "traceEvents_runId_runs_id_fkey" FOREIGN KEY ("runId") REFERENCES "runs"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "traceEvents" ADD CONSTRAINT "traceEvents_attemptId_stepAttempts_id_fkey" FOREIGN KEY ("attemptId") REFERENCES "stepAttempts"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_userId_users_id_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_rootFolderId_fileEntries_id_fkey" FOREIGN KEY ("rootFolderId") REFERENCES "fileEntries"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_defaultTaskId_tasks_id_fkey" FOREIGN KEY ("defaultTaskId") REFERENCES "tasks"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_defaultModelName_models_name_fkey" FOREIGN KEY ("defaultModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_defaultDecisionModelName_models_name_fkey" FOREIGN KEY ("defaultDecisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_defaultVisionModelName_models_name_fkey" FOREIGN KEY ("defaultVisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_defaultOcrModelName_models_name_fkey" FOREIGN KEY ("defaultOcrModelName") REFERENCES "models"("name") ON DELETE SET NULL;