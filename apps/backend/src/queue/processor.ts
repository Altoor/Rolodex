import { db, getAppSettings } from "@repo/db";
import { warmQueuedRows } from "./model-warmup";
import { settleStandardRunIfIdle } from "./run-store";
import { processDecisionStep } from "./processors/decision-step";
import { processToolStep } from "./processors/tool-step";
import { processUserDecisionStep } from "./processors/user-decision-step";
import {
  claimStep,
  enqueueStep,
  findNextQueuedStep,
  finishStep,
  hasPrioritizedExclusiveStep,
  resetRunningSteps,
} from "./step-store";
import { inheritedForkFields } from "./joins";
import {
  loadSubflowInstance,
  resolveInstanceEntryTaskId,
  resolveNextTarget,
} from "./subflow-boundary";
import type { QueuedRow, TaskRow } from "./types";

// A single in-process guard: only one queue loop runs at a time. A wake-up
// arriving while the loop runs is remembered so the loop re-checks the queue
// after it drains, instead of exiting just before work becomes runnable.
let processing = false;
let rerunRequested = false;

/** Delay before retrying the loop after a transient queue/bookkeeping error. */
const QUEUE_RECOVERY_DELAY_MS = 1000;

function waitForRecovery(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, QUEUE_RECOVERY_DELAY_MS));
}

/**
 * Kicks off the queue loop. If a loop is already running, it is asked to run
 * once more after it drains. Fire-and-forget; called by the createQueuedTask
 * mutation, run settlement and the join release sweep.
 */
export function triggerQueue(): void {
  if (processing) {
    rerunRequested = true;
    return;
  }
  void processQueue();
}

/**
 * Rows still marked "running" after a restart are re-queued, so a chain
 * picks up where the process died.
 */
export async function resetStaleRunningTasks(): Promise<void> {
  const resetCount = await resetRunningSteps();

  if (resetCount > 0) {
    console.info(`Queue: reset ${resetCount} stuck running task(s) to queued`);
    triggerQueue();
  }
}

async function processQueue(): Promise<void> {
  if (processing) {
    rerunRequested = true;
    return;
  }

  processing = true;
  try {
    do {
      rerunRequested = false;
      try {
        await runQueueLoop();
      } catch (err) {
        // A loop-level failure must not leave queued work abandoned with no
        // future trigger. Log it and re-enter after a short delay.
        console.error("Queue loop failed; retrying:", err);
        rerunRequested = true;
        await waitForRecovery();
      }
    } while (rerunRequested);
  } finally {
    processing = false;
  }
}

async function runQueueLoop(): Promise<void> {
  const running = new Map<number, Promise<void>>();
  let exclusiveRunning = false;

  /** Starts one step and keeps it in the in-flight map until it settles. */
  const launch = (row: QueuedRow, task: TaskRow): void => {
    const promise = (async () => {
      try {
        await processStep(row, task);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        await finishStep(row.id, "failed", {
          note: `queue error: ${message}`,
        }).catch((finishError) => {
          console.error(
            `Queue: could not mark step ${row.id} failed after "${message}":`,
            finishError,
          );
        });
      } finally {
        running.delete(row.id);
        if (!task.canRunInParallel) exclusiveRunning = false;
        // Standard chains can fan out; this only ends the run once every
        // branch has settled.
        await settleStandardRunIfIdle(row.runId).catch(() => undefined);
      }
    })();

    running.set(row.id, promise);
    if (!task.canRunInParallel) exclusiveRunning = true;
  };

  /** Loads the task for a step. */
  const loadRunnableTask = async (
    row: QueuedRow,
  ): Promise<TaskRow | undefined> => {
    return db.query.tasks.findFirst({
      where: { id: row.taskId },
    });
  };

  for (;;) {
    try {
      // While steps are running, warm the model for whatever is next so the
      // load overlaps the current work instead of delaying the next step.
      if (running.size > 0) {
        const upcoming = await findNextQueuedStep();
        if (upcoming) void warmQueuedRows([upcoming]);
      }

      // Nothing is running: prioritized work goes first, then parallel-capable,
      // then exclusive.
      if (running.size === 0) {
        const row = await findNextQueuedStep();
        if (!row) {
          // No in-process step owns a running row. If bookkeeping failed
          // after claim, move the orphan back to queued instead of silently
          // abandoning the rest of its chain.
          const recovered = await resetRunningSteps();
          if (recovered > 0) {
            console.warn(
              `Queue: recovered ${recovered} orphaned running task(s)`,
            );
            continue;
          }
          break;
        }

        const task = await loadRunnableTask(row);
        if (!task) {
          await finishStep(row.id, "failed", {
            note: "task no longer exists",
          });
          await settleStandardRunIfIdle(row.runId).catch(() => undefined);
          continue;
        }

        launch(row, task);
        continue;
      }

      // An exclusive step owns the queue until it finishes.
      if (exclusiveRunning) {
        if (running.size > 0) await Promise.race(running.values());
        continue;
      }

      // A prioritized exclusive step must be next. Do not start more parallel
      // work; let the in-flight steps drain so it can run alone.
      if (await hasPrioritizedExclusiveStep()) {
        if (running.size > 0) await Promise.race(running.values());
        continue;
      }

      const settings = await getAppSettings();
      const maxParallel = Math.max(1, settings.maxParallelTasks);

      if (running.size < maxParallel) {
        const row = await findNextQueuedStep({ onlyParallel: true });
        if (row) {
          const task = await loadRunnableTask(row);
          if (!task) {
            await finishStep(row.id, "failed", {
              note: "task no longer exists",
            });
            await settleStandardRunIfIdle(row.runId).catch(() => undefined);
            continue;
          }

          launch(row, task);
          continue;
        }
      }

      // No parallel work can start; wait for capacity or for all of it to
      // drain so an exclusive step can finally run. The map can drain while
      // `getAppSettings`/`findNextQueuedStep` above were in flight, and racing
      // an empty iterator would wait forever.
      if (running.size > 0) {
        await Promise.race(running.values());
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(
        `Queue loop iteration failed (${message}); retrying:`,
        err,
      );
      await waitForRecovery();
    }
  }

  await Promise.allSettled(running.values());
}

async function processStep(row: QueuedRow, task: TaskRow): Promise<void> {
  const claimed = await claimStep(row, task.name);
  if (!claimed) return;

  // Instance boundaries are routing rows, not tools. The entry row jumps into
  // the shared template; the exit row continues the parent flow.
  if (task.subflowBoundaryRole === "entry") {
    const instance = await loadSubflowInstance(task.subflowInstanceId ?? -1);
    if (!instance) {
      await finishStep(row.id, "failed", {
        note: "subflow instance no longer exists",
      });
      return;
    }
    const nextTaskId = await resolveInstanceEntryTaskId(instance);
    if (nextTaskId == null) {
      await finishStep(row.id, "failed", {
        note: "subflow instance entry task no longer exists",
      });
      return;
    }
    await enqueueStep({
      taskId: nextTaskId,
      subflowInstanceId: instance.id,
      state: row.state,
      toolState: row.toolState,
      depth: row.depth + 1,
      parentQueuedTaskId: row.id,
      runId: row.runId,
      queued_by: row.queued_by,
      model: row.model,
      decisionModel: row.decisionModel,
      ...inheritedForkFields(row),
    });
    await finishStep(
      row.id,
      "completed",
      {
        branch: "result",
        nextTaskId,
        summary: `Entered subflow "${instance.name}"`,
      },
      `entered ${instance.name}`,
    );
    return;
  }

  if (task.subflowBoundaryRole === "exit") {
    const nextTaskId = task.fallbackTaskId;
    if (nextTaskId != null) {
      await enqueueStep({
        taskId: nextTaskId,
        subflowInstanceId: null,
        state: row.state,
        toolState: row.toolState,
        depth: row.depth + 1,
        parentQueuedTaskId: row.id,
        runId: row.runId,
        queued_by: row.queued_by,
        model: row.model,
        decisionModel: row.decisionModel,
        ...inheritedForkFields(row),
      });
    }
    await finishStep(
      row.id,
      "completed",
      {
        branch: nextTaskId != null ? "result" : "none",
        nextTaskId,
        summary:
          nextTaskId != null
            ? "Left the subflow"
            : "Subflow exit has no next task — run finished",
      },
      "left subflow",
    );
    return;
  }

  // Input nodes are entry-only markers. When a run is started from one, it
  // continues from the linked task instead of treating the marker as work.
  if (task.type === "input") {
    const target = await resolveNextTarget(
      row,
      task.id,
      task.fallbackTaskId,
      "fallback",
    );
    if (target != null) {
      await enqueueStep({
        taskId: target.taskId,
        subflowInstanceId: target.subflowInstanceId,
        state: row.state,
        toolState: row.toolState,
        depth: row.depth + 1,
        parentQueuedTaskId: row.id,
        runId: row.runId,
        queued_by: row.queued_by,
        model: row.model,
        decisionModel: row.decisionModel,
        ...inheritedForkFields(row),
      });
    }
    await finishStep(
      row.id,
      "completed",
      {
        branch: target != null ? "result" : "none",
        nextTaskId: target?.taskId ?? null,
        summary:
          target != null
            ? "Passed through input"
            : "Input has no next task — run finished",
      },
      target != null ? "passed through input" : "input has no next task",
    );
    return;
  }

  if (task.type === "tool") {
    const settings = await getAppSettings();
    await processToolStep(row, task, settings.maxChainDepth);
    return;
  }

  if (task.type === "userDecision") {
    try {
      await processUserDecisionStep(row, task);
    } catch (err) {
      await finishStep(row.id, "failed", {
        note: `user decision error: ${
          err instanceof Error ? err.message : String(err)
        }`,
      });
    }
    return;
  }

  if (task.type !== "decision" || task.decisionId == null) {
    await finishStep(row.id, "completed", {
      note: `skipped: task type "${task.type}" is not runnable yet`,
    });
    return; // chain stops here; the queue keeps moving
  }

  const settings = await getAppSettings();
  await processDecisionStep(row, task, settings.maxChainDepth);
}
