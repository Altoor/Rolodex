import { GraphQLError } from "graphql";
import { eq } from "drizzle-orm";
import {
  db,
  getAppSettings,
  tasks,
  updateAppSettings,
  type TranscriberBackend,
  type UpdateAppSettingsInput,
} from "@repo/db";

function validateHttpUrl(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    throw new GraphQLError(`${field} must be a valid URL`, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new GraphQLError(`${field} must use http or https`, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  return trimmed;
}

export async function getAppSettingsForApi() {
  return getAppSettings();
}

async function validateModelName(
  name: string | null | undefined,
  field: string,
): Promise<void> {
  const trimmed = name?.trim();
  if (!trimmed) return;

  const model = await db.query.models.findFirst({
    where: { name: trimmed },
  });

  if (!model) {
    throw new GraphQLError(`${field} model not found`, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  if (!model.pulled) {
    throw new GraphQLError(`${field} model is not installed`, {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }
}

export async function updateAppSettingsForApi(input: UpdateAppSettingsInput) {
  if (input.ollamaBaseUrl !== undefined) {
    input = {
      ...input,
      ollamaBaseUrl: validateHttpUrl(input.ollamaBaseUrl, "ollamaBaseUrl"),
    };
  }

  if (input.whisperApiUrl !== undefined) {
    input = {
      ...input,
      whisperApiUrl: validateHttpUrl(input.whisperApiUrl, "whisperApiUrl"),
    };
  }

  if (input.maxParallelTasks !== undefined) {
    if (
      !Number.isInteger(input.maxParallelTasks) ||
      input.maxParallelTasks < 1 ||
      input.maxParallelTasks > 50
    ) {
      throw new GraphQLError("maxParallelTasks must be between 1 and 50", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
  }

  if (input.maxChainDepth !== undefined) {
    if (
      !Number.isInteger(input.maxChainDepth) ||
      input.maxChainDepth < 1 ||
      input.maxChainDepth > 1000
    ) {
      throw new GraphQLError("maxChainDepth must be between 1 and 1000", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }
  }

  if (input.defaultTaskId !== undefined && input.defaultTaskId !== null) {
    const [task] = await db
      .select({ id: tasks.id, isDraft: tasks.isDraft })
      .from(tasks)
      .where(eq(tasks.id, input.defaultTaskId))
      .limit(1);

    if (!task) {
      throw new GraphQLError("defaultTaskId task not found", {
        extensions: { code: "BAD_USER_INPUT" },
      });
    }

    if (task.isDraft) {
      throw new GraphQLError(
        "The installation default starting task cannot be a draft",
        { extensions: { code: "BAD_USER_INPUT" } },
      );
    }
  }

  for (const [field, value] of [
    ["defaultModelName", input.defaultModelName],
    ["defaultDecisionModelName", input.defaultDecisionModelName],
    ["defaultVisionModelName", input.defaultVisionModelName],
    ["defaultOcrModelName", input.defaultOcrModelName],
  ] as const) {
    await validateModelName(value, field);
  }

  if (input.ollamaKeepAlive !== undefined) {
    const raw = input.ollamaKeepAlive?.trim();
    if (raw) {
      const isInteger = /^-?\d+$/.test(raw);
      // Ollama accepts seconds (-1 keeps the model resident) or Go-style
      // durations such as 30m, 1h, or 500ms. Duration values must be positive.
      const isDuration = /^(\d+(\.\d+)?(ns|us|µs|ms|s|m|h))+$/.test(raw);

      if ((isInteger && Number(raw) < -1) || (!isInteger && !isDuration)) {
        throw new GraphQLError(
          "ollamaKeepAlive must be a duration such as 30m, a positive number of seconds, -1 (keep loaded), or empty to use the server default",
          { extensions: { code: "BAD_USER_INPUT" } },
        );
      }
    }
  }

  return updateAppSettings(input);
}

export type { TranscriberBackend };
