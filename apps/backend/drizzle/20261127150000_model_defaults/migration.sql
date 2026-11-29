ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultModelName" text;--> statement-breakpoint
ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultDecisionModelName" text;--> statement-breakpoint
ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultVisionModelName" text;--> statement-breakpoint
ALTER TABLE "appSettings" ADD COLUMN IF NOT EXISTS "defaultOcrModelName" text;--> statement-breakpoint
ALTER TABLE "userSettings" ADD COLUMN IF NOT EXISTS "defaultOcrModelName" text;--> statement-breakpoint
ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultModelName_models_name_fkey" FOREIGN KEY ("defaultModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultDecisionModelName_models_name_fkey" FOREIGN KEY ("defaultDecisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultVisionModelName_models_name_fkey" FOREIGN KEY ("defaultVisionModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "appSettings" ADD CONSTRAINT "appSettings_defaultOcrModelName_models_name_fkey" FOREIGN KEY ("defaultOcrModelName") REFERENCES "models"("name") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "userSettings" ADD CONSTRAINT "userSettings_defaultOcrModelName_models_name_fkey" FOREIGN KEY ("defaultOcrModelName") REFERENCES "models"("name") ON DELETE SET NULL;
