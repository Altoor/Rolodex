import { resetModelWarmupCache } from "@repo/ai";
import { builder } from "../builder";
import { requireAdmin } from "../auth";
import { AppSettings, TranscriberBackend } from "./app-settings";
import { updateAppSettingsForApi } from "./app-settings-service";

builder.mutationType({
  fields: (t) => ({
    updateAppSettings: t.field({
      type: AppSettings,
      args: {
        ollamaBaseUrl: t.arg.string({ required: false }),
        transcriberBackend: t.arg({
          type: TranscriberBackend,
          required: false,
        }),
        whisperApiUrl: t.arg.string({ required: false }),
        whisperModel: t.arg.string({ required: false }),
        maxParallelTasks: t.arg.int({ required: false }),
        maxChainDepth: t.arg.int({ required: false }),
        ollamaKeepAlive: t.arg.string({ required: false }),
        preloadModels: t.arg.boolean({ required: false }),
        warmModelsOnStartup: t.arg.boolean({ required: false }),
        defaultTaskId: t.arg.int({ required: false }),
        defaultModelName: t.arg.string({ required: false }),
        defaultDecisionModelName: t.arg.string({ required: false }),
        defaultVisionModelName: t.arg.string({ required: false }),
        defaultOcrModelName: t.arg.string({ required: false }),
      },
      resolve: async (_root, args, ctx) => {
        requireAdmin(ctx);
        const updated = await updateAppSettingsForApi({
          ollamaBaseUrl: args.ollamaBaseUrl ?? undefined,
          transcriberBackend: args.transcriberBackend ?? undefined,
          whisperApiUrl: args.whisperApiUrl ?? undefined,
          whisperModel: args.whisperModel,
          maxParallelTasks: args.maxParallelTasks ?? undefined,
          maxChainDepth: args.maxChainDepth ?? undefined,
          ollamaKeepAlive: args.ollamaKeepAlive,
          preloadModels: args.preloadModels ?? undefined,
          warmModelsOnStartup: args.warmModelsOnStartup ?? undefined,
          defaultTaskId: args.defaultTaskId,
          defaultModelName: args.defaultModelName,
          defaultDecisionModelName: args.defaultDecisionModelName,
          defaultVisionModelName: args.defaultVisionModelName,
          defaultOcrModelName: args.defaultOcrModelName,
        });

        // Endpoint/keep-alive changes invalidate the in-process warm state.
        resetModelWarmupCache();
        return updated;
      },
    }),
  }),
});
