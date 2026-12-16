CREATE TABLE "evaluationAttachments" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "evaluationAttachments_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"evaluationId" integer NOT NULL,
	"name" text NOT NULL,
	"contentType" text DEFAULT 'text/plain' NOT NULL,
	"size" integer DEFAULT 0 NOT NULL,
	"content" text NOT NULL,
	"createdAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "evaluations" ADD COLUMN "todos" json DEFAULT '[]' NOT NULL;--> statement-breakpoint
CREATE INDEX "evaluation_attachments_evaluation_idx" ON "evaluationAttachments" ("evaluationId","createdAt");--> statement-breakpoint
ALTER TABLE "evaluationAttachments" ADD CONSTRAINT "evaluationAttachments_evaluationId_evaluations_id_fkey" FOREIGN KEY ("evaluationId") REFERENCES "evaluations"("id") ON DELETE CASCADE;