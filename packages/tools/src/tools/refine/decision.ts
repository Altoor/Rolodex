import type { RefineResponse } from "./parse";
import type { RewriteScore } from "./scoring";

export interface RefineThresholds {
  /** Minimum LLM confidence to accept an interpretation directly. */
  certaintyScore: number;
  /** Below this confidence, ask without running the score test. */
  askThreshold: number;
  /** Minimum decision-model improvement score for a medium-confidence rewrite. */
  minimumScore: number;
  allowSplit: boolean;
  maxTasks: number;
}

export type RefineDecisionMode = "passthrough" | "refine" | "ask" | "split";

export type RefineAskReason =
  | "low-confidence"
  | "medium-score"
  | "multiple-tasks";

export interface RefineDecision {
  mode: RefineDecisionMode;
  /** Final single state (original when passing through). */
  refined: string;
  /** Self-contained states, used when `mode === "split"`. */
  tasks: string[];
  confidence: number;
  taskConfidence: number;
  /** Normalised decision-model score when the score test ran. */
  clarityScore: number | null;
  reason: string;
  askReason: RefineAskReason | null;
}

function normalise(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

function sameState(a: string, b: string): boolean {
  return normalise(a).toLowerCase() === normalise(b).toLowerCase();
}

function uniqueTasks(tasks: string[], maxTasks: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const task of tasks) {
    const text = task.trim();
    if (!text) continue;
    const key = normalise(text).toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(text);
    if (result.length >= maxTasks) break;
  }

  return result;
}

export interface DecideRefinementInput {
  response: RefineResponse;
  originalState: string;
  thresholds: RefineThresholds;
  /** Null when the score test was not needed or could not run. */
  score: RewriteScore | null;
}

/** Pure confidence and split policy, separate from model calls and the queue. */
export function decideRefinement(
  input: DecideRefinementInput,
): RefineDecision {
  const { response, originalState, thresholds, score } = input;
  const tasks = uniqueTasks(response.tasks, thresholds.maxTasks);
  const refined = normalise(response.refined || originalState);
  const reasons = response.reason.trim();

  const base = {
    confidence: response.confidence,
    taskConfidence: response.taskConfidence,
    clarityScore: score?.normalized ?? null,
    reason: reasons,
  };

  const wantsSplit =
    thresholds.allowSplit && (response.multipleTasks || tasks.length > 1);
  // `multipleTasks: false` with several task strings is a contradiction. The
  // model is not sure enough to split on its own, so the user decides.
  const splitIsContradictory =
    wantsSplit && !response.multipleTasks && tasks.length > 1;

  if (
    wantsSplit &&
    !splitIsContradictory &&
    response.taskConfidence >= thresholds.certaintyScore
  ) {
    return {
      ...base,
      mode: "split",
      refined,
      tasks,
      askReason: null,
    };
  }

  if (wantsSplit) {
    return {
      ...base,
      mode: "ask",
      refined,
      tasks,
      askReason: "multiple-tasks",
    };
  }

  // A clear, confident single state passes through untouched. Some models
  // mark a vague state "clear" but put the real instruction only in `tasks`;
  // prefer that concrete task when it differs from the original.
  const proposed =
    sameState(refined, originalState) &&
    tasks[0] != null &&
    !sameState(tasks[0], originalState)
      ? tasks[0]
      : refined;

  if (
    response.clarity === "clear" &&
    sameState(proposed, originalState) &&
    response.confidence >= thresholds.askThreshold
  ) {
    return {
      ...base,
      mode: "passthrough",
      refined: originalState.trim(),
      tasks,
      askReason: null,
    };
  }

  const single = proposed;

  if (sameState(single, originalState)) {
    return {
      ...base,
      mode: "passthrough",
      refined: originalState.trim(),
      tasks,
      askReason: null,
    };
  }

  if (response.confidence >= thresholds.certaintyScore) {
    return { ...base, mode: "refine", refined: single, tasks, askReason: null };
  }

  if (response.confidence < thresholds.askThreshold) {
    return {
      ...base,
      mode: "ask",
      refined: single,
      tasks,
      askReason: "low-confidence",
    };
  }

  const scorePassed =
    score != null &&
    score.normalized >= thresholds.minimumScore &&
    score.confidence >= thresholds.askThreshold;

  if (scorePassed) {
    return { ...base, mode: "refine", refined: single, tasks, askReason: null };
  }

  return {
    ...base,
    mode: "ask",
    refined: single,
    tasks,
    askReason: "medium-score",
  };
}

export interface RefineQuestionOption {
  id: string;
  label: string;
  description?: string;
  nextState?: string;
  nextStates?: string[];
  recommended?: boolean;
}

export interface RefineQuestion {
  prompt: string;
  options: RefineQuestionOption[];
  recommendedOptionId: string | null;
}

function short(value: string, max = 160): string {
  const text = normalise(value);
  return text.length <= max ? text : `${text.slice(0, max - 1)}…`;
}

/** Builds the two (or three) choices shown when the tool asks the user. */
export function buildRefineQuestion(
  decision: RefineDecision,
  originalState: string,
): RefineQuestion | null {
  if (decision.mode !== "ask") return null;

  if (decision.askReason === "multiple-tasks") {
    const count = decision.tasks.length;
    const recommendSplit =
      decision.taskConfidence >= 0.5 &&
      decision.tasks.some(
        (task) => !sameState(task, decision.refined),
      );
    return {
      prompt: `I found ${count} possible tasks. Treat this as one task or split it?`,
      recommendedOptionId: recommendSplit ? "split" : "single",
      options: [
        {
          id: "split",
          label: `Split into ${count} tasks`,
          description: decision.tasks.map((task) => short(task, 100)).join(" · "),
          nextStates: decision.tasks,
          recommended: recommendSplit,
        },
        {
          id: "single",
          label: "Treat as one task",
          description: short(decision.refined),
          nextState: decision.refined,
          recommended: !recommendSplit,
        },
      ],
    };
  }

  const recommendRefined = decision.confidence >= 0.5;
  return {
    prompt: `Did you mean "${short(decision.refined)}"?`,
    recommendedOptionId: recommendRefined ? "refined" : "original",
    options: [
      {
        id: "refined",
        label: `Yes: "${short(decision.refined)}"`,
        ...(decision.reason ? { description: decision.reason } : {}),
        nextState: decision.refined,
        recommended: recommendRefined,
      },
      {
        id: "original",
        label: `Keep original: "${short(originalState)}"`,
        description: "Use the state exactly as the user wrote it.",
        nextState: originalState,
        recommended: !recommendRefined,
      },
    ],
  };
}
