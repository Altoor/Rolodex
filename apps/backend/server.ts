import "dotenv/config";
import { createYoga } from "graphql-yoga";
import { createServer } from "node:http";
import { createApiRouter } from "@repo/api";
import { schema } from "./src/schema/index.ts";
import { extractUser } from "./src/auth-token.ts";
import { resetStaleRunningTasks, triggerQueue } from "./src/queue/index.ts";
import { settleIdleStandardRuns } from "./src/queue/run-store.ts";
import { warmConfiguredModels } from "./src/queue/model-warmup.ts";
import { syncStandardFlows } from "./src/schema/task/standardFlow/service.ts";
import { apiRuntime } from "./src/api/runtime.ts";
import { handleFileUploadRequest } from "./src/schema/file/file-upload.ts";
import { handleFileViewRequest } from "./src/schema/file/file-view-service.ts";
import { startEvaluationScheduler } from "./src/schema/evaluation/evaluation-scheduler.ts";

const yoga = createYoga({
  schema,
  // Applies to GraphQL JSON and multipart uploads. Per-file and file-count
  // limits are enforced in uploadFilesForApi before reading each stream.
  maxRequestBodySize: 25 * 1024 * 1024,
  context: async ({ request }) => {
    const user = await extractUser(request.headers.get("authorization"));
    return { user };
  },
});

const api = createApiRouter({ runtime: apiRuntime });

const server = createServer((req, res) => {
  if (api.handleRequest(req, res)) return;

  const url = new URL(req.url ?? "/", "http://localhost");
  const pathname = url.pathname;

  // The server only starts listening after migrations finish, so a
  // successful response here also means the schema is ready.
  if (pathname === "/health" || pathname === "/health/") {
    res.statusCode = 200;
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.end(JSON.stringify({ status: "ok" }));
    return;
  }

  if (pathname === "/files/upload" || pathname === "/files/upload/") {
    void handleFileUploadRequest(req, res);
    return;
  }

  if (/^\/files\/\d+\/content\/?$/.test(pathname)) {
    void handleFileViewRequest(req, res);
    return;
  }

  yoga.requestListener(req, res);
});

server.on("upgrade", (req, socket, head) => {
  if (api.handleUpgrade(req, socket, head)) return;
  socket.destroy();
});

// A stray unhandled rejection should log, not take the queue server down.
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled rejection:", reason);
});
process.on("uncaughtException", (err) => {
  console.error("Uncaught exception:", err);
});

server.listen(4000, () => {
  console.info("Server is running on http://localhost:4000/graphql");
  // Startup order matters: settle interrupted work and reconcile the standard
  // catalog before the queue can pick up a step. Otherwise a step can run
  // against a template whose definition is still mid-resync.
  void (async () => {
    try {
      await resetStaleRunningTasks();
      const settled = await settleIdleStandardRuns();
      if (settled > 0) {
        console.info(`Queue: settled ${settled} idle standard run(s)`);
      }
    } catch (err: unknown) {
      console.error("Idle standard run settlement failed:", err);
    }

    // Add newly published standard flows/versions without touching customized
    // or user-created flows. This makes a container update self-applying.
    try {
      const result = await syncStandardFlows();
      console.info(
        `Standard flows: ${result.added} added, ${result.updated} updated, ${result.skippedCustomized} customized copies left alone`,
      );
    } catch (err: unknown) {
      console.error(
        "Standard flow sync failed:",
        err instanceof Error ? err.message : String(err),
      );
    }

    triggerQueue();
    void warmConfiguredModels();
    // Per-evaluation opt-in only; a fresh install has no due rows.
    startEvaluationScheduler();
  })();
  // Remove trial schemas/directories left behind by a crashed process.
  void import("./src/assisted/application/cleanup-trials.ts")
    .then(({ cleanUpOrphanTrialWorkspaces }) => cleanUpOrphanTrialWorkspaces())
    .catch((err: unknown) => {
      console.error("Orphan trial cleanup failed:", err);
    });
});
