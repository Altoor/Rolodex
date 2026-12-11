import type {
  CaseActual,
  DecisionExpected,
  EvalCase,
  EvalTargetKind,
  FlowExpected,
  MetricScore,
  PromptExpected,
} from "./types";
import type { MetricJudge } from "./judge";
import {
  clamp01,
  longestCommonSubsequenceLength,
  normalizeAnswer,
  normalizeText,
  overlapCount,
} from "./text";

export function exactMatchScore(expected: string, actual: string): number {
  return normalizeAnswer(expected) === normalizeAnswer(actual) ? 1 : 0;
}

export function containsScore(
  required: readonly string[],
  actual: string,
  caseSensitive = false,
): MetricScore {
  if (required.length === 0) return { metric: "contains", score: 1 };
  const haystack = caseSensitive ? actual : actual.toLowerCase();
  const missing = required.filter((needle) => {
    const value = caseSensitive ? needle : needle.toLowerCase();
    return !haystack.includes(value);
  });

  return {
    metric: "contains",
    score: clamp01((required.length - missing.length) / required.length),
    details: missing.length > 0 ? { missing } : undefined,
  };
}

export function decisionAccuracyScore(
  expected: DecisionExpected,
  actual: CaseActual,
): MetricScore {
  const chosen = actual.decisionOption?.trim() ?? "";
  const target = expected.option.trim();
  const score = normalizeAnswer(chosen) === normalizeAnswer(target) ? 1 : 0;

  return {
    metric: "decisionAccuracy",
    score,
    details: { expected: target, actual: chosen || null },
  };
}

/**
 * Positional/order-sensitive agreement between expected and observed tool
 * calls: the fraction of the expected call sequence reproduced in order.
 */
export function toolCallAccuracyScore(
  expected: readonly string[],
  actual: readonly string[],
): MetricScore {
  if (expected.length === 0) {
    return {
      metric: "toolCallAccuracy",
      score: 1,
      details: { expected: [], actual },
    };
  }
  const lcs = longestCommonSubsequenceLength(expected, actual);
  return {
    metric: "toolCallAccuracy",
    score: clamp01(lcs / expected.length),
    details: {
      expected,
      actual,
      matchedInOrder: lcs,
    },
  };
}

/**
 * RAGAS-style tool-call F1 over the multiset of invoked tools. Precision
 * penalizes extra calls; recall penalizes missing calls.
 */
export function toolCallF1Score(
  expected: readonly string[],
  actual: readonly string[],
): MetricScore {
  if (expected.length === 0 && actual.length === 0) {
    return { metric: "toolCallF1", score: 1 };
  }
  const matched = overlapCount(expected, actual);
  const precision = actual.length === 0 ? 0 : matched / actual.length;
  const recall = expected.length === 0 ? 1 : matched / expected.length;
  const f1 =
    precision + recall === 0
      ? 0
      : (2 * precision * recall) / (precision + recall);

  return {
    metric: "toolCallF1",
    score: clamp01(f1),
    details: { expected, actual, matched, precision, recall },
  };
}

export async function factualCorrectnessScore(
  judge: MetricJudge,
  reference: string,
  actual: string,
  context?: string,
): Promise<MetricScore> {
  const verdict = await judge.score({
    metric: "factualCorrectness",
    instruction:
      "Decide whether the candidate is factually consistent with the reference. Penalize contradictions and omissions that change the meaning; ignore style.",
    reference,
    candidate: actual,
    context,
  });
  return {
    metric: "factualCorrectness",
    score: clamp01(verdict.score),
    reason: verdict.reason,
  };
}

export async function goalAccuracyScore(
  judge: MetricJudge,
  goal: string,
  actual: string,
  context?: string,
): Promise<MetricScore> {
  const verdict = await judge.score({
    metric: "goalAccuracy",
    instruction:
      "Decide whether the candidate achieved the stated goal. Score 1 only when the goal is fully satisfied by the candidate.",
    reference: goal,
    candidate: actual,
    context,
  });
  return {
    metric: "goalAccuracy",
    score: clamp01(verdict.score),
    reason: verdict.reason,
  };
}

/** Optional per-case fact list, judged as one combined reference. */
export async function factCoverageScore(
  judge: MetricJudge,
  facts: readonly string[],
  actual: string,
): Promise<MetricScore> {
  if (facts.length === 0) return { metric: "factualCorrectness", score: 1 };
  return factualCorrectnessScore(
    judge,
    facts.map((fact) => `- ${fact}`).join("\n"),
    actual,
    "The reference lists facts that must all be preserved.",
  );
}

export interface MetricEvaluateContext {
  kind: EvalTargetKind;
  testCase: EvalCase;
  actual: CaseActual;
}

export interface MetricDefinition {
  name: string;
  description: string;
  /** Which target kinds and expectations this metric applies to. */
  appliesTo(context: MetricEvaluateContext): boolean;
  evaluate(context: MetricEvaluateContext): Promise<MetricScore> | MetricScore;
}

function promptExpected(testCase: EvalCase): PromptExpected {
  return (testCase.expected ?? {}) as PromptExpected;
}

function decisionExpected(testCase: EvalCase): DecisionExpected | null {
  const expected = testCase.expected as DecisionExpected | undefined;
  return expected && typeof expected.option === "string" ? expected : null;
}

function flowExpected(testCase: EvalCase): FlowExpected {
  return (testCase.expected ?? {}) as FlowExpected;
}

/**
 * v1 native metric set. RAG retrieval metrics (faithfulness, context
 * precision/recall) are intentionally absent: they need retrieved context in
 * `CaseActual` and can be added as new MetricDefinitions without touching the
 * runner or storage.
 */
export function nativeMetrics(judge: MetricJudge): MetricDefinition[] {
  return [
    {
      name: "exactMatch",
      description: "Case/whitespace-insensitive exact output match.",
      appliesTo: ({ kind, testCase }) =>
        kind === "prompt" && promptExpected(testCase).output !== undefined,
      evaluate: ({ testCase, actual }) => ({
        metric: "exactMatch",
        score: exactMatchScore(
          promptExpected(testCase).output ?? "",
          actual.output,
        ),
      }),
    },
    {
      name: "contains",
      description: "Fraction of required substrings present in the output.",
      appliesTo: ({ kind, testCase }) =>
        kind === "prompt" &&
        (promptExpected(testCase).contains?.length ?? 0) > 0,
      evaluate: ({ testCase, actual }) => {
        const expected = promptExpected(testCase);
        return containsScore(
          expected.contains ?? [],
          actual.output,
          expected.caseSensitive ?? false,
        );
      },
    },
    {
      name: "factualCorrectness",
      description: "Judge-graded factual consistency with a reference answer.",
      appliesTo: ({ kind, testCase }) =>
        kind === "prompt" &&
        ((promptExpected(testCase).facts?.length ?? 0) > 0 ||
          (promptExpected(testCase).output !== undefined &&
            (promptExpected(testCase).contains?.length ?? 0) === 0)),
      evaluate: async ({ testCase, actual }) => {
        const expected = promptExpected(testCase);
        if ((expected.facts?.length ?? 0) > 0) {
          return factCoverageScore(judge, expected.facts ?? [], actual.output);
        }
        return factualCorrectnessScore(
          judge,
          expected.output ?? "",
          actual.output,
          `Input:\n${normalizeText(testCase.input)}`,
        );
      },
    },
    {
      name: "decisionAccuracy",
      description: "Exact match of the decision option chosen by the model.",
      appliesTo: ({ kind, testCase }) =>
        kind === "decision" && decisionExpected(testCase) !== null,
      evaluate: ({ testCase, actual }) => {
        const expected = decisionExpected(testCase);
        if (!expected) {
          return {
            metric: "decisionAccuracy",
            score: 0,
            reason: "no expected option",
          };
        }
        return decisionAccuracyScore(expected, actual);
      },
    },
    {
      name: "toolCallAccuracy",
      description:
        "Fraction of the expected tool sequence reproduced in order.",
      appliesTo: ({ kind, testCase }) =>
        kind === "flow" && (flowExpected(testCase).toolCalls?.length ?? 0) > 0,
      evaluate: ({ testCase, actual }) =>
        toolCallAccuracyScore(
          flowExpected(testCase).toolCalls ?? [],
          actual.toolCalls ?? [],
        ),
    },
    {
      name: "toolCallF1",
      description: "Multiset precision/recall of invoked tools.",
      appliesTo: ({ kind, testCase }) =>
        kind === "flow" && (flowExpected(testCase).toolCalls?.length ?? 0) > 0,
      evaluate: ({ testCase, actual }) =>
        toolCallF1Score(
          flowExpected(testCase).toolCalls ?? [],
          actual.toolCalls ?? [],
        ),
    },
    {
      name: "goalAccuracy",
      description: "Judge-graded success against the flow's end goal.",
      appliesTo: ({ kind, testCase }) =>
        kind === "flow" && Boolean(flowExpected(testCase).goal?.trim()),
      evaluate: async ({ testCase, actual }) =>
        goalAccuracyScore(
          judge,
          flowExpected(testCase).goal ?? "",
          actual.output,
          [
            `Input:\n${normalizeText(testCase.input)}`,
            `Tool calls: ${(actual.toolCalls ?? []).join(" -> ") || "(none)"}`,
          ].join("\n"),
        ),
    },
    {
      name: "finalContains",
      description:
        "Fraction of required substrings present in the final state.",
      appliesTo: ({ kind, testCase }) =>
        kind === "flow" &&
        (flowExpected(testCase).finalContains?.length ?? 0) > 0,
      evaluate: ({ testCase, actual }) => ({
        ...containsScore(
          flowExpected(testCase).finalContains ?? [],
          actual.output,
          false,
        ),
        metric: "finalContains",
      }),
    },
  ];
}
