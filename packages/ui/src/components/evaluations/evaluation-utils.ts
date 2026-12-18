import type {
  AttachmentDraft,
  EvaluationFormState,
  EvaluationRecord,
  TargetKind,
  TodoDraft,
} from "./evaluation-types";

export const NONE_MODEL = "__default__";
export const MAX_EVALUATION_FILE_BYTES = 1_000_000;

export const TARGET_KIND_LABEL: Record<TargetKind, string> = {
  prompt: "Prompt task",
  decision: "Decision",
  flow: "Standard flow",
};

export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

export const EMPTY_FORM: EvaluationFormState = {
  name: "",
  description: "",
  targetKind: "flow",
  targetKey: "",
  targetVersion: "",
  state: "",
  toolConfig: "",
  fileIds: [],
  attachments: [],
  todos: [],
  expectedOutput: "",
  expectedContains: "",
  expectedFacts: "",
  expectedOption: "",
  expectedToolCalls: "",
  expectedGoal: "",
  expectedFinalContains: "",
  generationModel: "",
  decisionModel: "",
  judgeModel: "",
  passThreshold: "0.5",
};

export function lines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function commaList(value: string): string[] {
  return value
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function numberOrNull(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export function scoreOf(summary: unknown): number | null {
  if (!summary || typeof summary !== "object") return null;
  const value = (summary as Record<string, unknown>).overallScore;
  return typeof value === "number" ? value : null;
}

export function passedOf(
  summary: unknown,
): { passed: number; total: number } | null {
  if (!summary || typeof summary !== "object") return null;
  const record = summary as Record<string, unknown>;
  if (
    typeof record.passedCount !== "number" ||
    typeof record.caseCount !== "number"
  ) {
    return null;
  }
  return { passed: record.passedCount, total: record.caseCount };
}

export function formatScore(summary: unknown): string {
  const score = scoreOf(summary);
  return score == null ? "—" : `${Math.round(score * 100)}%`;
}

export function formatDateTime(value: unknown): string {
  if (typeof value === "string" || typeof value === "number") {
    return new Date(value).toLocaleString();
  }
  if (value instanceof Date) return value.toLocaleString();
  return "—";
}

export function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildExpected(
  form: EvaluationFormState,
): Record<string, unknown> {
  if (form.targetKind === "prompt") {
    const contains = lines(form.expectedContains);
    const facts = lines(form.expectedFacts);
    return {
      ...(form.expectedOutput.trim()
        ? { output: form.expectedOutput.trim() }
        : {}),
      ...(contains.length ? { contains } : {}),
      ...(facts.length ? { facts } : {}),
    };
  }
  if (form.targetKind === "decision") {
    return form.expectedOption.trim()
      ? { option: form.expectedOption.trim() }
      : {};
  }
  const toolCalls = commaList(form.expectedToolCalls);
  const finalContains = lines(form.expectedFinalContains);
  return {
    ...(toolCalls.length ? { toolCalls } : {}),
    ...(form.expectedGoal.trim() ? { goal: form.expectedGoal.trim() } : {}),
    ...(finalContains.length ? { finalContains } : {}),
  };
}

export function expectedIsEmpty(expected: Record<string, unknown>): boolean {
  return Object.keys(expected).length === 0;
}

export function parseToolConfig(
  value: string,
): { ok: true; value: unknown } | { ok: false; error: string } {
  if (!value.trim()) return { ok: true, value: null };
  try {
    return { ok: true, value: JSON.parse(value) };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Invalid JSON",
    };
  }
}

export function formFromEvaluation(
  evaluation: EvaluationRecord,
): EvaluationFormState {
  const expected =
    evaluation.expected && typeof evaluation.expected === "object"
      ? (evaluation.expected as Record<string, unknown>)
      : {};
  const stringArray = (value: unknown): string =>
    Array.isArray(value)
      ? value
          .filter((item): item is string => typeof item === "string")
          .join("\n")
      : "";
  const kind: TargetKind =
    evaluation.targetKind === "prompt" || evaluation.targetKind === "decision"
      ? evaluation.targetKind
      : "flow";
  const todos: TodoDraft[] = Array.isArray(evaluation.todos)
    ? evaluation.todos.flatMap((item) => {
        if (!item || typeof item !== "object") return [];
        const record = item as Record<string, unknown>;
        const name = typeof record.name === "string" ? record.name : "";
        if (!name.trim()) return [];
        return [
          {
            name,
            description:
              typeof record.description === "string" ? record.description : "",
            done: record.done === true,
            doByDate:
              typeof record.doByDate === "string"
                ? record.doByDate.slice(0, 16)
                : "",
          },
        ];
      })
    : [];
  const attachments: AttachmentDraft[] = (evaluation.attachments ?? []).flatMap(
    (attachment) =>
      attachment?.name
        ? [
            {
              id: attachment.id ?? undefined,
              name: attachment.name,
              contentType: attachment.contentType ?? "text/plain",
              size: attachment.size ?? 0,
            },
          ]
        : [],
  );

  return {
    id: evaluation.id ?? undefined,
    name: evaluation.name ?? "",
    description: evaluation.description ?? "",
    targetKind: kind,
    targetKey: evaluation.targetKey ?? "",
    targetVersion: evaluation.targetVersion?.toString() ?? "",
    state: evaluation.state ?? "",
    toolConfig: evaluation.toolConfig
      ? JSON.stringify(evaluation.toolConfig, null, 2)
      : "",
    fileIds: evaluation.fileIds ?? [],
    attachments,
    todos,
    expectedOutput: typeof expected.output === "string" ? expected.output : "",
    expectedContains: stringArray(expected.contains),
    expectedFacts: stringArray(expected.facts),
    expectedOption: typeof expected.option === "string" ? expected.option : "",
    expectedToolCalls: stringArray(expected.toolCalls),
    expectedGoal: typeof expected.goal === "string" ? expected.goal : "",
    expectedFinalContains: stringArray(expected.finalContains),
    generationModel: evaluation.generationModel ?? "",
    decisionModel: evaluation.decisionModel ?? "",
    judgeModel: evaluation.judgeModel ?? "",
    passThreshold: (evaluation.passThreshold ?? 0.5).toString(),
  };
}
