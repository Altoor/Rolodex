import { randomUUID } from "node:crypto";
import type { ToolExecution, ToolStateEntry } from "@repo/tools";
import type { queuedTasks } from "@repo/db";
import { MAX_FOREACH_ITEMS } from "../../constants";
import type { QueuedRow } from "../../types";
import { planNormalNext } from "./enqueue-normal";

function newForkGroupId(): string {
  return randomUUID();
}

export type QueuedStepInsert = typeof queuedTasks.$inferInsert;

export interface PlanForeachArgs {
  row: QueuedRow;
  execution: ToolExecution;
  nextTaskId: number | null;
  nextState: string;
  nextToolState: ToolStateEntry[];
  /** The foreach task's optional post-fan-out barrier task. */
  joinTaskId?: number | null;
  /** Resolved instance scope for per-item (or single) steps. */
  subflowInstanceId?: number | null;
  /** Resolved instance scope for the join barrier step. */
  joinSubflowInstanceId?: number | null;
  /** Configured maximum chain depth for the run. */
  maxChainDepth: number;
}

export interface ForeachPlan {
  /** Only set when the tool actually produced a foreach result. */
  itemCount?: number;
  nextTaskId: number | null;
  nextSteps: QueuedStepInsert[];
  /** Set when this fan-out created a join barrier row. */
  forkGroupId?: string;
  /** The inserted join row, when one was planned. */
  joinTaskId?: number;
  note?: string;
  failureNote?: string;
}

/**
 * Plans the fan-out rows for a foreach tool. Planning is separated from
 * insertion so the caller can validate the whole fan-out first.
 *
 * A foreach-configured tool may still return a plain single result (for
 * example refine_prompt passing through or refining one task). In that case
 * the execution carries no `foreach` payload, and the flow continues once to
 * the resolved next task instead of treating the result as an empty fan-out.
 */
export function planForeach({
  row,
  execution,
  nextTaskId,
  nextState,
  nextToolState,
  joinTaskId,
  subflowInstanceId,
  joinSubflowInstanceId,
  maxChainDepth,
}: PlanForeachArgs): ForeachPlan {
  const itemScope =
    subflowInstanceId !== undefined
      ? subflowInstanceId
      : (row.subflowInstanceId ?? null);

  if (execution.foreach == null) {
    if (nextTaskId == null) {
      return { nextTaskId: null, nextSteps: [] };
    }
    return {
      nextTaskId,
      nextSteps: [
        planNormalNext({
          row,
          execution,
          nextTaskId,
          subflowInstanceId: itemScope,
          nextState,
          nextToolState,
        }),
      ],
    };
  }

  const items = execution.foreach.items ?? [];
  const itemCount = items.length;

  if (row.forkGroupId != null) {
    return {
      itemCount,
      nextTaskId,
      nextSteps: [],
      failureNote:
        "foreach cannot be nested inside another foreach fan-out yet; stop the outer fan-in before fanning out again",
    };
  }

  if (items.length > MAX_FOREACH_ITEMS) {
    return {
      itemCount,
      nextTaskId,
      nextSteps: [],
      failureNote: `foreach returned ${items.length} items; max is ${MAX_FOREACH_ITEMS}`,
    };
  }

  const forkTaskId = execution.foreach.nextTaskId ?? nextTaskId;

  if (items.length > 0 && forkTaskId == null) {
    return {
      itemCount,
      nextTaskId,
      nextSteps: [],
      failureNote: "foreach has no next task configured",
    };
  }

  if (items.length > 0 && row.depth >= maxChainDepth) {
    return {
      itemCount,
      nextTaskId: null,
      nextSteps: [],
      note: `max chain depth (${maxChainDepth}) reached — run stopped`,
    };
  }

  const joinScope =
    joinSubflowInstanceId !== undefined ? joinSubflowInstanceId : itemScope;

  // A barrier without per-item work still has to run so the rest of the flow
  // continues with an empty result set.
  if (items.length === 0) {
    if (joinTaskId == null) {
      // Leave the continuation decision to the caller: an empty foreach at a
      // subflow boundary can still leave through its exit task.
      return {
        itemCount,
        nextTaskId: null,
        nextSteps: [],
      };
    }

    const forkGroupId = newForkGroupId();
    return {
      itemCount,
      nextTaskId: null,
      forkGroupId,
      joinTaskId,
      nextSteps: [
        {
          taskId: joinTaskId,
          subflowInstanceId: joinScope,
          state: nextState,
          toolState: nextToolState,
          depth: row.depth + 1,
          parentQueuedTaskId: row.id,
          runId: row.runId,
          queued_by: row.queued_by,
          model: execution.nextModel ?? row.model,
          decisionModel: execution.nextDecisionModel ?? row.decisionModel,
          status: "queued",
          isJoin: true,
          forkGroupId,
          forkIndex: null,
        },
      ],
    };
  }

  // Without a join barrier the fan-out behaves exactly as before; only a
  // barrier needs the shared fork lineage.
  const forkGroupId = joinTaskId != null ? newForkGroupId() : undefined;
  const nextSteps: QueuedStepInsert[] = items.map((item, index) => ({
    taskId: forkTaskId!,
    subflowInstanceId: itemScope,
    state: execution.foreach?.itemStates?.[index] ?? nextState,
    toolState: [...nextToolState, item],
    depth: row.depth + 1,
    parentQueuedTaskId: row.id,
    runId: row.runId,
    queued_by: row.queued_by,
    model: execution.nextModel ?? row.model,
    decisionModel: execution.nextDecisionModel ?? row.decisionModel,
    isJoin: false,
    ...(forkGroupId ? { forkGroupId, forkIndex: index } : {}),
  }));

  if (joinTaskId != null) {
    nextSteps.push({
      taskId: joinTaskId,
      subflowInstanceId: joinScope,
      state: nextState,
      toolState: nextToolState,
      depth: row.depth + 1,
      parentQueuedTaskId: row.id,
      runId: row.runId,
      queued_by: row.queued_by,
      model: execution.nextModel ?? row.model,
      decisionModel: execution.nextDecisionModel ?? row.decisionModel,
      status: "waiting",
      isJoin: true,
      forkGroupId,
      forkIndex: null,
    });
  }

  return {
    itemCount,
    nextTaskId: forkTaskId,
    nextSteps,
    forkGroupId,
    joinTaskId: joinTaskId ?? undefined,
  };
}
