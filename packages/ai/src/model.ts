import { eq } from "drizzle-orm";
import { db, getAppSettings, models, userSettings } from "@repo/db";

/** Default generation model for prompts and other LLM-backed tools. */
export const DEFAULT_MODEL = "gemma4:e4b";

/** System One decision model. Kept separate because generation models are not
 * necessarily valid decision models. */
export const DEFAULT_DECISION_MODEL = "tev1:4b";

/** Treat blank model names as unset. */
function configured(value: string | null | undefined): string | undefined {
  return value?.trim() || undefined;
}

/** Resolution order: user override, installation default, built-in default. */
export function resolveGenerationModel(
  userModel: string | null | undefined,
  appModel: string | null | undefined,
): string {
  return configured(userModel) ?? configured(appModel) ?? DEFAULT_MODEL;
}

/** Resolution order: user override, installation default, built-in default. */
export function resolveDecisionModel(
  userModel: string | null | undefined,
  appModel: string | null | undefined,
): string {
  return (
    configured(userModel) ?? configured(appModel) ?? DEFAULT_DECISION_MODEL
  );
}

/** Resolution order: user override, installation default, environment. */
export function resolveVisionModelName(
  userModel: string | null | undefined,
  appModel: string | null | undefined,
  envModel: string | null | undefined,
): string | undefined {
  return configured(userModel) ?? configured(appModel) ?? configured(envModel);
}

/** OCR resolves like vision, then falls back to the resolved vision model. */
export function resolveOcrModelName(
  userModel: string | null | undefined,
  appModel: string | null | undefined,
  envModel: string | null | undefined,
  visionModel: string | undefined,
): string | undefined {
  return (
    configured(userModel) ??
    configured(appModel) ??
    configured(envModel) ??
    visionModel
  );
}

export async function getModelForUser(userId: number): Promise<string> {
  const [settings] = await db
    .select({ defaultModelName: userSettings.defaultModelName })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const userModel = configured(settings?.defaultModelName);
  if (userModel) return userModel;

  const app = await getAppSettings();
  return resolveGenerationModel(userModel, app.defaultModelName);
}

export async function getDecisionModelForUser(userId: number): Promise<string> {
  const [settings] = await db
    .select({
      defaultDecisionModelName: userSettings.defaultDecisionModelName,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const userModel = configured(settings?.defaultDecisionModelName);
  if (userModel) return userModel;

  // Deliberately do not fall back to the generation model: generation models
  // may not be System One decision models.
  const app = await getAppSettings();
  return resolveDecisionModel(userModel, app.defaultDecisionModelName);
}

/**
 * Vision model used by image description. Unlike the generation model, there
 * is no safe built-in default: a text-only model would silently fail. Resolution
 * order: the user's override, the installation default, then VISION_MODEL.
 */
export async function getVisionModelForUser(userId: number): Promise<string> {
  const [settings] = await db
    .select({ defaultVisionModelName: userSettings.defaultVisionModelName })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const userModel = configured(settings?.defaultVisionModelName);
  if (userModel) return userModel;

  const app = await getAppSettings();
  const resolved = resolveVisionModelName(
    userModel,
    app.defaultVisionModelName,
    process.env.VISION_MODEL,
  );

  if (!resolved) {
    throw new Error(
      "No vision model configured. Choose one in Settings or set VISION_MODEL.",
    );
  }

  return resolved;
}

/**
 * OCR model used by `read_image_file`. Resolves the user's override, then the
 * installation default, then OCR_MODEL. When none is configured it falls back
 * to the vision model, so existing installations keep working.
 */
export async function getOcrModelForUser(userId: number): Promise<string> {
  const [settings] = await db
    .select({ defaultOcrModelName: userSettings.defaultOcrModelName })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);

  const userModel = configured(settings?.defaultOcrModelName);
  if (userModel) return userModel;

  const app = await getAppSettings();
  const resolved = resolveOcrModelName(
    userModel,
    app.defaultOcrModelName,
    process.env.OCR_MODEL,
    undefined,
  );

  if (resolved) return resolved;

  return getVisionModelForUser(userId);
}

export async function assertPulledModel(name: string): Promise<void> {
  const [model] = await db
    .select({ name: models.name, pulled: models.pulled })
    .from(models)
    .where(eq(models.name, name))
    .limit(1);

  if (!model) {
    throw new Error(`Unknown model "${name}"`);
  }

  if (!model.pulled) {
    throw new Error(`Model "${name}" is not installed`);
  }
}
