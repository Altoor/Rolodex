import {
  evaluateWhere,
  serializeToolState,
  validateWhereExpression,
} from "@repo/tools";
import type { FlowAgent } from "./flow-agent";
import type {
  DecisionDefinition,
  FlowDefinition,
  FlowStep,
  FlowTask,
} from "./types";

export interface SimulateFlowOptions {
  definition: FlowDefinition;
  input: string;
  agent: FlowAgent;
  /** Defaults to the first task in the definition. */
  startTaskId?: number;
  maxSteps?: number;
  /** Deterministic user-decision answers keyed by task name. */
  userDecisionAnswers?: Record<string, string>;
  /** Initial tool state, for example files materialized by the UI. */
  toolState?: Record<string, unknown>[];
}

export interface SimulatedFlow {
  output: string;
  state: string;
  toolState: Record<string, unknown>[];
  toolCalls: string[];
  decisionAnswers: Record<string, string>;
  steps: FlowStep[];
  /** Set when the run stopped early because of a malformed graph. */
  error?: string;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function stringValue(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

/**
 * Tolerant template resolution for evaluation. Unlike the runtime tool, a
 * missing path stays as the literal placeholder so a fixture author sees the
 * mistake in the score instead of crashing the whole dataset.
 */
export function interpolateEvalTemplate(
  template: string,
  state: string,
  toolState: Record<string, unknown>[],
): string {
  // Keep both names in sync: datasets historically used `{{input}}` while
  // flow configs use `{{state}}`.
  const merged: Record<string, unknown> = {
    input: state,
    state,
    text: state,
  };
  for (const entry of toolState) Object.assign(merged, entry);
  const lastText = [...toolState]
    .reverse()
    .map((entry) => stringValue(entry.text))
    .find((value) => value !== undefined);
  if (lastText) merged.text = lastText;

  return template.replace(
    /\{\{\s*([^{}]+?)\s*\}\}/g,
    (placeholder, rawPath) => {
      const path = String(rawPath).trim();
      let value: unknown = merged;
      for (const part of path.split(".")) {
        if (!value || typeof value !== "object") {
          value = undefined;
          break;
        }
        value = (value as Record<string, unknown>)[part];
      }
      if (value === undefined || value === null) return placeholder;
      if (typeof value === "string") return value;
      if (typeof value === "number" || typeof value === "boolean") {
        return String(value);
      }
      return JSON.stringify(value);
    },
  );
}

function toolStateOutput(entries: Record<string, unknown>[]): string {
  const text = [...entries]
    .reverse()
    .map((entry) => stringValue(entry.text))
    .find((value) => value !== undefined);
  if (text) return text;

  const meaningful = entries.filter((entry) => entry.text !== undefined);
  if (meaningful.length === 0) return "";
  return serializeToolState(meaningful, "json");
}

function serializeForState(
  entries: Record<string, unknown>[],
  format: unknown,
): string {
  return serializeToolState(entries, format === "text" ? "text" : "json");
}

function decisionForTask(
  definition: FlowDefinition,
  task: FlowTask,
): DecisionDefinition | null {
  const decisions = definition.decisions ?? [];
  const match =
    decisions.find(
      (decision) => decision.id != null && decision.id === task.decisionId,
    ) ??
    (typeof task.decision === "object" && task.decision
      ? (task.decision as DecisionDefinition)
      : null);
  return match ?? null;
}

function normalizeOption(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

/**
 * Walks an exported flow definition without the task queue or database. This
 * is deliberately a small interpreter: prompt/text tasks call the agent,
 * decisions follow task results, and the common deterministic utility tools
 * (if/set_state/append_state/end_flow) are honored. Unknown tools fall back to
 * the task's fallbackTaskId so a dataset can still be scored.
 */
export async function simulateFlow(
  options: SimulateFlowOptions,
): Promise<SimulatedFlow> {
  const { definition, agent } = options;
  const maxSteps = options.maxSteps ?? 50;
  const tasks = new Map(definition.tasks.map((task) => [task.id, task]));
  const start = options.startTaskId ?? definition.tasks[0]?.id;

  let state = options.input;
  let toolState: Record<string, unknown>[] = [...(options.toolState ?? [])];
  let currentId: number | null = start ?? null;
  const toolCalls: string[] = [];
  const decisionAnswers: Record<string, string> = {};
  const steps: FlowStep[] = [];
  let error: string | undefined;

  for (let index = 0; index < maxSteps && currentId != null; index += 1) {
    const task = tasks.get(currentId);
    if (!task) {
      error = `task ${currentId} is not in the flow definition`;
      break;
    }

    const step: FlowStep = {
      taskId: task.id,
      taskName: task.name,
      taskType: task.type,
    };

    let nextTaskId: number | null = null;

    if (task.type === "decision") {
      const decision = decisionForTask(definition, task);
      const answer = decision
        ? await agent.runDecision({ task, decision, state, toolState })
        : null;
      const chosen = answer ?? null;
      if (chosen) decisionAnswers[task.name] = chosen;
      const result = (task.taskResults ?? []).find(
        (candidate) =>
          normalizeOption(candidate.option) === normalizeOption(chosen),
      );
      if (result?.appendState && chosen) {
        state = `${state}\n\n${chosen}`;
      }
      nextTaskId = result?.resultTaskId ?? task.fallbackTaskId ?? null;
      step.decisionOption = chosen ?? undefined;
    } else if (task.type === "userDecision") {
      const answers = options.userDecisionAnswers ?? {};
      const chosen =
        answers[task.name] ??
        task.userDecisionOptions?.[0]?.value ??
        task.userDecisionOptions?.[0]?.label ??
        null;
      if (chosen) decisionAnswers[task.name] = chosen;
      const option = (task.userDecisionOptions ?? []).find(
        (candidate) =>
          normalizeOption(candidate.value) === normalizeOption(chosen) ||
          normalizeOption(candidate.label) === normalizeOption(chosen),
      );
      if (option?.appendState && chosen) state = `${state}\n\n${chosen}`;
      nextTaskId = option?.resultTaskId ?? task.fallbackTaskId ?? null;
      step.decisionOption = chosen ?? undefined;
    } else if (task.type === "tool" || task.type === "textPrompt") {
      const toolKey = task.toolKey ?? "prompt";
      toolCalls.push(toolKey);
      step.toolKey = toolKey;

      const config = asRecord(task.toolConfig) ?? {};

      if (toolKey === "if") {
        const where = config.where;
        if (where !== undefined) {
          const expression = validateWhereExpression(where);
          const path = stringValue(config.path);
          const entries =
            path === undefined
              ? toolState
              : toolState.flatMap((entry) => {
                  const value = entry[path];
                  return Array.isArray(value) ? value : [];
                });
          const result = evaluateWhere(entries, expression, {
            quantifier: config.quantifier === "every" ? "every" : "some",
          });
          nextTaskId = result.matched
            ? (task.onTrueTaskId ?? task.fallbackTaskId ?? null)
            : (task.onFalseTaskId ?? task.fallbackTaskId ?? null);
        } else {
          nextTaskId = task.fallbackTaskId ?? null;
        }
      } else if (toolKey === "set_state") {
        const serialized = serializeForState(toolState, config.format);
        state = serialized;
        if (config.clearToolState !== false) toolState = [];
        nextTaskId = task.fallbackTaskId ?? null;
      } else if (toolKey === "append_state") {
        const serialized = serializeForState(toolState, config.format);
        const separator = state.trim() ? "\n\n" : "";
        state = `${state}${separator}${serialized}`;
        if (config.clearToolState !== false) toolState = [];
        nextTaskId = task.fallbackTaskId ?? null;
      } else if (toolKey === "end_flow") {
        if (config.includeState === true) {
          toolState = [...toolState, { state }];
        }
        nextTaskId = null;
      } else if (toolKey === "display_block" || toolKey === "join") {
        nextTaskId = task.fallbackTaskId ?? null;
      } else {
        const template =
          stringValue(config.prompt) ?? stringValue(task.prompt) ?? task.name;
        const prompt = interpolateEvalTemplate(template, state, toolState);
        const system = stringValue(config.system);
        const output = await agent.runPrompt({
          task,
          prompt,
          system,
          state,
          toolState,
        });
        step.output = output;
        if (toolKey === "prompt") {
          toolState = [...toolState, { text: output }];
        } else {
          toolState = [...toolState, { text: output, tool: toolKey }];
        }
        nextTaskId = task.fallbackTaskId ?? null;
      }
    }

    step.nextTaskId = nextTaskId;
    steps.push(step);
    currentId = nextTaskId;
  }

  if (currentId != null && !error) {
    error = `flow exceeded maxSteps (${maxSteps}) at task ${currentId}`;
  }

  const output = state !== options.input ? state : toolStateOutput(toolState);

  return {
    output: output || state,
    state,
    toolState,
    toolCalls,
    decisionAnswers,
    steps,
    ...(error ? { error } : {}),
  };
}
