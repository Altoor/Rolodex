import { getDecisionModelForUser, getModelForUser } from "@repo/ai";
import type {
  ToolAsk,
  ToolExecution,
  ToolStateEntry,
} from "@repo/tools";
import { loadJoinBranches } from "../joins";
import { awaitStep, enqueueSteps, finishStep } from "../step-store";
import type { QueuedRow, TaskRow } from "../types";
import type { PendingChoice, PendingChoiceOption } from "../user-choice";
import { applyToolState } from "./tool-step/apply-tool-state";
import { buildToolResult } from "./tool-step/build-tool-result";
import {
  planForeach,
  type QueuedStepInsert,
} from "./tool-step/enqueue-foreach";
import { planNormalNext } from "./tool-step/enqueue-normal";
import { resolveToolBranch } from "./tool-step/resolve-tool-branch";
import { validateToolStep } from "./tool-step/validate-tool";
import { resolveNextTarget } from "../subflow-boundary";

export interface ToolAttemptOutcome {
  result: Record<string, unknown>;
  summary?: string;
  nextState: string;
  nextToolState: ToolStateEntry[];
  nextSteps: QueuedStepInsert[];
  /** Resolved first target, set even when the step parks before planning. */
  nextTaskId: number | null;
  /** Set when the tool needs the user to confirm a decision. */
  ask?: ToolAsk;
}

export type ToolAttemptExecution =
  | { ok: true; toolKey: string; outcome: ToolAttemptOutcome }
  | { ok: false; toolKey: string | null; note: string };

/**
 * The flow-graph source handle a tool step fired. Subflow exits are matched
 * against these exact ids, so a switch must report its matched case rather
 * than a human-readable branch label.
 */
function subflowExitHandle(task: TaskRow, execution: ToolExecution): string {
  if (task.toolKey === "switch") {
    const output = execution.output;
    const matchedCaseId =
      output != null && typeof output === "object" && !Array.isArray(output)
        ? (output as Record<string, unknown>).matchedCaseId
        : null;
    return typeof matchedCaseId === "string"
      ? `switch:case:${encodeURIComponent(matchedCaseId)}`
      : "switch:default";
  }

  if (execution.branch === "true" || execution.branch === "false") {
    return execution.branch;
  }

  return "fallback";
}

/**
 * Executes a tool and plans its next steps without completing the step or
 * inserting anything.
 */
export async function executeToolAttempt(
  row: QueuedRow,
  task: TaskRow,
  maxChainDepth: number,
): Promise<ToolAttemptExecution> {
  const validation = validateToolStep(task);
  if (!validation.ok) {
    return {
      ok: false,
      toolKey: validation.toolKey,
      note: validation.note,
    };
  }

  const { tool, toolKey, outputType, toolConfig } = validation;

  try {
    const model =
      row.model ?? task.model ?? (await getModelForUser(row.queued_by));
    const decisionModel =
      row.decisionModel ??
      task.decisionModel ??
      (await getDecisionModelForUser(row.queued_by));

    const fork = await loadJoinBranches(row);

    const execution = await tool.execute({
      userId: row.queued_by,
      runId: row.runId,
      taskId: task.id,
      queuedTaskId: row.id,
      state: row.state,
      toolState: row.toolState,
      outputType,
      config: toolConfig,
      model,
      decisionModel,
      ...(fork ? { fork } : {}),
    });

    const nextToolState = applyToolState(
      row,
      execution,
      outputType,
      toolConfig,
    );
    const nextState = execution.nextState ?? row.state;

    const resolved = resolveToolBranch(task, execution);
    const endFlow = execution.endFlow === true;
    let nextTaskId = endFlow ? null : resolved.nextTaskId;
    let note = endFlow ? undefined : resolved.note;
    let nextSteps: QueuedStepInsert[] = [];
    const childQueuedTaskIds: number[] = [];
    let itemCount: number | undefined;
    let forkGroupId: string | undefined;
    let joinTaskId: number | undefined;

    if (outputType === "normal") {
      if (endFlow) {
        nextTaskId = null;
      } else if (row.depth >= maxChainDepth) {
        nextTaskId = null;
        note = `max chain depth (${maxChainDepth}) reached — run stopped`;
      } else {
        // A task with no internal successor may leave through an instance
        // exit; otherwise it simply ends the chain.
        const target = await resolveNextTarget(
          row,
          task.id,
          nextTaskId,
          subflowExitHandle(task, execution),
        );
        nextTaskId = target?.taskId ?? null;
        if (target) {
          nextSteps = [
            planNormalNext({
              row,
              execution,
              nextTaskId: target.taskId,
              subflowInstanceId: target.subflowInstanceId,
              nextState,
              nextToolState,
            }),
          ];
        }
      }
    } else if (execution.ask) {
      // A parked foreach step has not produced its items yet. Keep the fork
      // target so the answer can fan out, but do not plan (and discard) rows.
      nextTaskId = resolved.nextTaskId;
    } else {
      const handle = subflowExitHandle(task, execution);

      if (endFlow) {
        nextTaskId = null;
      } else if (execution.foreach == null) {
        // A foreach-configured tool may return a single result without a
        // fan-out (for example refine_prompt refining or passing through one
        // task). Continue once through the normal target instead of treating
        // it as an empty foreach.
        if (row.depth >= maxChainDepth) {
          nextTaskId = null;
          note = `max chain depth (${maxChainDepth}) reached — run stopped`;
        } else {
          const target = await resolveNextTarget(
            row,
            task.id,
            nextTaskId,
            handle,
          );
          nextTaskId = target?.taskId ?? null;

          const foreach = planForeach({
            row,
            execution,
            nextTaskId,
            nextState,
            nextToolState,
            joinTaskId: task.joinTaskId,
            subflowInstanceId: target?.subflowInstanceId ?? null,
            maxChainDepth,
          });

          itemCount = foreach.itemCount;
          nextSteps = foreach.nextSteps;
          nextTaskId = foreach.nextTaskId;
          forkGroupId = foreach.forkGroupId;
          joinTaskId = foreach.joinTaskId;

          if (foreach.failureNote) {
            return { ok: false, toolKey, note: foreach.failureNote };
          }
          if (foreach.note) note = foreach.note;
        }
      } else {
        const rawForkTaskId = execution.foreach.nextTaskId ?? nextTaskId;
        const rawJoinTaskId = task.joinTaskId ?? null;

        const forkTarget =
          rawForkTaskId == null
            ? null
            : await resolveNextTarget(row, task.id, rawForkTaskId, handle);
        const joinTarget =
          rawJoinTaskId == null
            ? null
            : await resolveNextTarget(row, task.id, rawJoinTaskId, handle);

        const foreach = planForeach({
          row,
          execution,
          nextTaskId: forkTarget?.taskId ?? null,
          nextState,
          nextToolState,
          joinTaskId: joinTarget?.taskId ?? null,
          subflowInstanceId: forkTarget?.subflowInstanceId ?? null,
          maxChainDepth,
          joinSubflowInstanceId: joinTarget?.subflowInstanceId ?? null,
        });

        itemCount = foreach.itemCount;
        nextSteps = foreach.nextSteps;
        nextTaskId = foreach.nextTaskId;
        forkGroupId = foreach.forkGroupId;
        joinTaskId = foreach.joinTaskId;

        if (foreach.failureNote) {
          return { ok: false, toolKey, note: foreach.failureNote };
        }

        if (foreach.note) note = foreach.note;

        // An empty foreach without a join barrier has no branch work, but at
        // the end of a placed subflow it still has to leave through the exit
        // so the parent flow can continue.
        if (
          foreach.itemCount === 0 &&
          nextSteps.length === 0 &&
          nextTaskId == null &&
          joinTarget == null
        ) {
          if (row.depth >= maxChainDepth) {
            note = `max chain depth (${maxChainDepth}) reached — run stopped`;
          } else {
            const exitTarget = await resolveNextTarget(
              row,
              task.id,
              null,
              handle,
            );
            if (exitTarget) {
              nextSteps = [
                planNormalNext({
                  row,
                  execution,
                  nextTaskId: exitTarget.taskId,
                  subflowInstanceId: exitTarget.subflowInstanceId,
                  nextState,
                  nextToolState,
                }),
              ];
              nextTaskId = exitTarget.taskId;
            } else {
              note = "foreach returned no items — run finished";
            }
          }
        }
      }
    }

    const result = buildToolResult({
      toolKey,
      execution,
      outputType,
      branch: resolved.branch,
      nextTaskId,
      itemCount,
      childQueuedTaskIds,
      note,
      endFlow,
      forkGroupId: forkGroupId ?? row.forkGroupId ?? undefined,
      isJoin: row.isJoin,
      joinTaskId,
    });

    return {
      ok: true,
      toolKey,
      outcome: {
        result,
        summary: execution.summary ?? note,
        nextState,
        nextToolState,
        nextSteps,
        nextTaskId,
        ...(execution.ask ? { ask: execution.ask } : {}),
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return { ok: false, toolKey, note: `tool error: ${message}` };
  }
}

export interface AskResumeOptions {
  /** Queue one child per `nextStates` entry (split confirmation). */
  fanOut: boolean;
  /** Barrier run after the fan-out, when the task has a join. */
  joinTaskId: number | null;
}

/** Builds the parked choice for a tool-initiated question. */
export function pendingChoiceForAsk(
  task: Pick<TaskRow, "id">,
  ask: ToolAsk,
  resultTaskId: number | null,
  resume: AskResumeOptions,
): PendingChoice {
  const options: PendingChoiceOption[] = ask.options.map((option, index) => {
    // A foreach task with a join must enter through the fan-out path even for
    // a single state, otherwise the barrier row is never created.
    const nextStates =
      resume.joinTaskId != null &&
      resume.fanOut &&
      option.nextStates === undefined &&
      option.nextState !== undefined
        ? [option.nextState]
        : option.nextStates;

    const value =
      option.toolStateAppend ?? option.nextState ?? nextStates ?? null;

    return {
      id: option.id || `toolAsk:${index}`,
      label: option.label,
      ...(option.description ? { description: option.description } : {}),
      value,
      resultTaskId,
      appendState: option.toolStateAppend !== undefined,
      source: "dynamic",
      sourceHandle: "fallback",
      ...(nextStates !== undefined
        ? { nextStates }
        : option.nextState !== undefined
          ? { nextState: option.nextState }
          : {}),
      ...(resume.joinTaskId != null ? { joinTaskId: resume.joinTaskId } : {}),
      ...(option.toolStateAppend !== undefined
        ? { toolStateAppend: option.toolStateAppend }
        : {}),
    };
  });

  return {
    kind: "toolAsk",
    taskId: task.id,
    prompt: ask.prompt,
    choiceType: ask.choiceType ?? "list",
    acceptLabel: ask.acceptLabel ?? "Continue",
    recommendedOptionId: ask.recommendedOptionId ?? null,
    options,
    createdAt: new Date().toISOString(),
  };
}

/** Executes a tool task and enqueues the resulting next step(s). */
export async function processToolStep(
  row: QueuedRow,
  task: TaskRow,
  maxChainDepth: number,
): Promise<void> {
  const execution = await executeToolAttempt(row, task, maxChainDepth);

  if (!execution.ok) {
    await finishStep(row.id, "failed", {
      toolKey: execution.toolKey,
      note: execution.note,
    });
    return;
  }

  const { result, summary, nextSteps, ask, nextTaskId } = execution.outcome;

  if (ask) {
    const pendingChoice = pendingChoiceForAsk(task, ask, nextTaskId, {
      fanOut: task.toolOutputType === "foreach",
      joinTaskId:
        task.toolOutputType === "foreach" ? (task.joinTaskId ?? null) : null,
    });
    await awaitStep(
      row.id,
      pendingChoice,
      result,
      summary ?? pendingChoice.prompt,
    );
    return;
  }

  if (nextSteps.length > 0) {
    const ids = await enqueueSteps(nextSteps);
    if (Array.isArray(result.childQueuedTaskIds)) {
      result.childQueuedTaskIds = ids;
    }
  }

  await finishStep(row.id, "completed", result, summary);
}
