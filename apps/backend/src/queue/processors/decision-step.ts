import type { SystemOneAnswer, SystemOneResponse } from "ollama";
import { db, type queuedTasks } from "@repo/db";
import {
  DEFAULT_MODEL,
  getDecisionModelForUser,
  getOllamaClient,
  getOllamaKeepAlive,
} from "@repo/ai";
import { setupQuestions } from "../../schema/ai/ai-service";
import { inheritedForkFields } from "../joins";
import {
  findMatchingResult,
  normalizedConfidence,
  summarizeAnswer,
} from "../result-matcher";
import { awaitStep, enqueueSteps, finishStep } from "../step-store";
import { resolveNextTarget } from "../subflow-boundary";
import type { QueuedRow, TaskRow } from "../types";
import {
  decisionResultLabel,
  decisionResultValue,
  type PendingChoice,
  type PendingChoiceOption,
} from "../user-choice";
import { buildDecisionModelState } from "./decision-state";

export type QueuedStepInsert = typeof queuedTasks.$inferInsert;

export interface DecisionAttemptOutcome {
  status: "completed" | "awaiting_choice";
  result: Record<string, unknown>;
  summary: string;
  nextSteps: QueuedStepInsert[];
  pendingChoice?: PendingChoice;
}

export type DecisionExecution =
  { ok: true; outcome: DecisionAttemptOutcome } | { ok: false; note: string };

/** Runs a decision and plans its next step without completing the row. */
export async function executeDecisionAttempt(
  row: QueuedRow,
  task: TaskRow,
  maxChainDepth: number,
): Promise<DecisionExecution> {
  const decisionId = task.decisionId;
  if (decisionId == null) {
    return {
      ok: false,
      note: `Task "${task.name}" is a decision task but has no decision attached. Choose or create a decision in the task builder, then run it again.`,
    };
  }

  const decision = await db.query.decisions.findFirst({
    where: { id: decisionId },
  });
  if (!decision) {
    return { ok: false, note: `decision ${decisionId} not found` };
  }

  const modelState = buildDecisionModelState(
    row.state,
    row.toolState,
    task.decisionStateConfig,
  );

  let response: SystemOneResponse | null = null;
  let answer: SystemOneAnswer | undefined;
  let model = DEFAULT_MODEL;
  let modelError: string | undefined;

  let questions: ReturnType<typeof setupQuestions>;
  try {
    questions = setupQuestions([
      {
        type: decision.type,
        instruction: decision.instruction,
        decisionPremise: decision.decisionPremise,
        options: decision.options ?? undefined,
        optionDescriptions: decision.optionDescriptions ?? undefined,
      },
    ]);
  } catch (err) {
    return {
      ok: false,
      note: `decision setup error: ${
        err instanceof Error ? err.message : String(err)
      }`,
    };
  }

  try {
    model =
      row.decisionModel ??
      task.decisionModel ??
      (await getDecisionModelForUser(row.queued_by));
    const ollama = await getOllamaClient();
    const keepAlive = await getOllamaKeepAlive();
    response = await ollama.systemone({
      model,
      state: modelState,
      questions,
      ...(keepAlive !== undefined ? { keep_alive: keepAlive } : {}),
    });
    answer = response.answers[decision.decisionPremise];

    if (!answer) {
      modelError = `no answer returned for premise "${decision.decisionPremise}"`;
    }
  } catch (err) {
    modelError = `systemone error: ${
      err instanceof Error ? err.message : String(err)
    }`;
  }

  const effectiveAnswer = answer;

  const results = (
    await db.query.taskResults.findMany({ where: { taskId: task.id } })
  ).sort((a, b) => a.id - b.id);

  // Only results that can actually continue are offered as a user choice.
  const candidates = results.filter((result) => result.resultTaskId != null);

  const match = effectiveAnswer
    ? findMatchingResult(results, effectiveAnswer)
    : undefined;

  const confidence = effectiveAnswer
    ? normalizedConfidence(effectiveAnswer)
    : null;

  if (match && effectiveAnswer) {
    const summary = summarizeAnswer(task.name, effectiveAnswer);
    let nextTaskId: number | null = match.resultTaskId;
    let note: string | undefined;
    const nextToolState = match.appendState
      ? [...row.toolState, { decision: effectiveAnswer }]
      : row.toolState;

    let nextSteps: QueuedStepInsert[] = [];
    if (row.depth >= maxChainDepth) {
      note = `max chain depth (${maxChainDepth}) reached — run stopped`;
    } else {
      const target = await resolveNextTarget(
        row,
        task.id,
        nextTaskId,
        String(match.id),
      );
      nextTaskId = target?.taskId ?? null;
      if (target) {
        nextSteps = [
          {
            taskId: target.taskId,
            subflowInstanceId: target.subflowInstanceId,
            // State is immutable for the whole run; decisions add to toolState.
            state: row.state,
            toolState: nextToolState,
            depth: row.depth + 1,
            parentQueuedTaskId: row.id,
            runId: row.runId,
            queued_by: row.queued_by,
            ...inheritedForkFields(row),
          },
        ];
      }
    }

    return {
      ok: true,
      outcome: {
        status: "completed",
        result: {
          answer,
          effectiveAnswer,
          normalizedConfidence: confidence,
          matchedResultId: match.id,
          usage: response?.usage ?? null,
          model,
          branch: "result",
          nextTaskId,
          summary,
          ...(note ? { note } : {}),
        },
        summary,
        nextSteps,
      },
    };
  }

  if (task.forceUserDecideIfNoMatch) {
    if (candidates.length === 0) {
      return {
        ok: false,
        note:
          modelError ??
          "no matching result and no result output has a target task",
      };
    }

    if (!answer && !modelError) {
      modelError = `no answer returned for premise "${decision.decisionPremise}"`;
    }

    const options: PendingChoiceOption[] = candidates.map((result, index) => ({
      id: `decision:${result.id}`,
      label: decisionResultLabel(result, index, decision.type),
      value: decisionResultValue(result, effectiveAnswer ?? null),
      resultTaskId: result.resultTaskId,
      appendState: result.appendState,
      source: "decisionResult",
      sourceHandle: String(result.id),
    }));

    const pendingChoice: PendingChoice = {
      kind: "decisionOutput",
      taskId: task.id,
      prompt:
        decision.instruction ||
        decision.decisionPremise ||
        `Choose an output for ${task.name}`,
      choiceType: "list",
      acceptLabel: "Choose",
      recommendedOptionId: null,
      options,
      createdAt: new Date().toISOString(),
    };

    const summary = `Decision "${task.name}": no match — waiting for user choice`;
    const note = modelError ?? undefined;

    return {
      ok: true,
      outcome: {
        status: "awaiting_choice",
        pendingChoice,
        result: {
          answer: answer ?? null,
          effectiveAnswer: effectiveAnswer ?? null,
          normalizedConfidence: confidence,
          matchedResultId: null,
          usage: response?.usage ?? null,
          model,
          branch: "awaiting_user",
          recommendedOptionId: null,
          summary,
          ...(note ? { note } : {}),
        },
        summary,
        nextSteps: [],
      },
    };
  }

  if (!answer || !effectiveAnswer) {
    return {
      ok: false,
      note:
        modelError ??
        `no answer returned for premise "${decision.decisionPremise}"`,
    };
  }

  const summary = summarizeAnswer(task.name, effectiveAnswer);
  let nextTaskId = task.fallbackTaskId ?? null;
  let note =
    nextTaskId == null
      ? "no matching result and no fallback — run finished"
      : undefined;

  let nextSteps: QueuedStepInsert[] = [];
  if (row.depth >= maxChainDepth) {
    const maxNote = `max chain depth (${maxChainDepth}) reached — run stopped`;
    note = note ? `${note}; ${maxNote}` : maxNote;
  } else {
    const target = await resolveNextTarget(
      row,
      task.id,
      nextTaskId,
      "fallback",
    );
    nextTaskId = target?.taskId ?? null;
    if (target) {
      note = undefined;
      nextSteps = [
        {
          taskId: target.taskId,
          subflowInstanceId: target.subflowInstanceId,
          state: row.state,
          toolState: row.toolState,
          depth: row.depth + 1,
          parentQueuedTaskId: row.id,
          runId: row.runId,
          queued_by: row.queued_by,
          ...inheritedForkFields(row),
        },
      ];
    }
  }

  const branch: "fallback" | "none" = nextTaskId != null ? "fallback" : "none";

  return {
    ok: true,
    outcome: {
      status: "completed",
      result: {
        answer,
        effectiveAnswer,
        normalizedConfidence: confidence,
        matchedResultId: null,
        usage: response?.usage ?? null,
        model,
        branch,
        nextTaskId,
        summary,
        ...(note ? { note } : {}),
      },
      summary,
      nextSteps,
    },
  };
}

/** Executes a decision task and enqueues the matching/fallback next step. */
export async function processDecisionStep(
  row: QueuedRow,
  task: TaskRow,
  maxChainDepth: number,
): Promise<void> {
  const execution = await executeDecisionAttempt(row, task, maxChainDepth);

  if (!execution.ok) {
    await finishStep(row.id, "failed", { note: execution.note });
    return;
  }

  const { outcome } = execution;

  if (outcome.status === "awaiting_choice" && outcome.pendingChoice) {
    await awaitStep(
      row.id,
      outcome.pendingChoice,
      outcome.result,
      outcome.summary,
    );
    return;
  }

  if (outcome.nextSteps.length > 0) {
    await enqueueSteps(outcome.nextSteps);
  }

  await finishStep(row.id, "completed", outcome.result, outcome.summary);
}
