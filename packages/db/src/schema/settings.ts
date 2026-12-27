import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { models } from "./models";
import { tasks } from "./tasks";

export const transcriberBackend = pgEnum("transcriberBackend", [
  "whisper_cpp",
  "faster_whisper",
]);

/**
 * Global application settings. The table is a singleton: the service always
 * reads and writes row id 1. Empty strings mean "fall back to the environment
 * default", which keeps container configuration usable without a migration seed.
 */
export const appSettings = pgTable("appSettings", {
  id: integer("id").primaryKey().default(1),
  ollamaBaseUrl: text("ollamaBaseUrl").notNull().default(""),
  transcriberBackend: transcriberBackend("transcriberBackend")
    .default("faster_whisper")
    .notNull(),
  whisperApiUrl: text("whisperApiUrl").notNull().default(""),
  whisperModel: text("whisperModel"),
  // Upper bound for steps the queue may execute at the same time.
  maxParallelTasks: integer("maxParallelTasks").default(5).notNull(),
  // Maximum number of chained steps a run may execute before it is stopped.
  maxChainDepth: integer("maxChainDepth").default(50).notNull(),
  // Optional per-request Ollama keep_alive. Null means "do not send one", so
  // the Ollama server's own OLLAMA_KEEP_ALIVE setting applies (the compose
  // files set 30m). This avoids the app overriding deployment configuration.
  ollamaKeepAlive: text("ollamaKeepAlive"),
  // Warm model-backed steps before they run, and optionally at startup.
  preloadModels: boolean("preloadModels").default(true).notNull(),
  warmModelsOnStartup: boolean("warmModelsOnStartup").default(false).notNull(),
  // Installation-wide default starting task. Users inherit it until they pick
  // their own task on the account page; null means "choose each run".
  defaultTaskId: integer("defaultTaskId").references(() => tasks.id, {
    onDelete: "set null",
  }),
  // Installation-wide model defaults. Users may override any of these in their
  // own settings; null falls back to the built-in or environment default.
  defaultModelName: text("defaultModelName").references(() => models.name, {
    onDelete: "set null",
  }),
  defaultDecisionModelName: text("defaultDecisionModelName").references(
    () => models.name,
    {
      onDelete: "set null",
    },
  ),
  defaultVisionModelName: text("defaultVisionModelName").references(
    () => models.name,
    {
      onDelete: "set null",
    },
  ),
  defaultOcrModelName: text("defaultOcrModelName").references(
    () => models.name,
    {
      onDelete: "set null",
    },
  ),
  updatedAt: timestamp("updatedAt", { withTimezone: true })
    .defaultNow()
    .notNull(),
});
