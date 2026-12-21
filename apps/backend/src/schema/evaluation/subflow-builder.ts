import { eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, subflows } from "@repo/db";
import {
  DEFAULT_DECISION_MODEL,
  getDecisionModelForUser,
  getModelForUser,
  getOllamaClient,
  getOllamaKeepAlive,
} from "@repo/ai";
import {
  createLiveAgent,
  createNativeMetricProvider,
  createOllamaDecisionChooser,
  createOllamaJudge,
  createOllamaTextGenerator,
  resolveGenerationModel,
  runEvaluation,
  type CaseActual,
  type EvalDataset,
  type FlowDefinition,
} from "@repo/evaluation";
import {
  getToolDefinition,
  listToolDefinitions,
  validateToolConfig,
} from "@repo/tools";
import {
  graphProblems,
  normalizeFileDefinition,
} from "../task/subflow/subflow-transfer/normalize";
import { importSubflowFile } from "../task/subflow/subflow-transfer/export-import";
import {
  loadSubflow,
  normaliseKey,
} from "../task/subflow/subflow-service";
import {
  appendBuildEvent,
  createBuildJob,
  getOwnedBuildJob,
  MAX_BUILD_ATTEMPTS,
  reopenBuildJob,
  setBuildStatus,
  type SubflowBuildJob,
} from "./subflow-build-jobs";
import { createEvaluationToolRunner } from "./evaluation-tool-runner";

/** Attempts granted for the first build and for each "Continue trying". */
export const DEFAULT_BUILD_ATTEMPTS = 5;
export const CONTINUE_BUILD_ATTEMPTS = 5;

export interface BuildSubflowInput {
  description: string;
  exampleInput?: string | null;
  generationModel?: string | null;
  decisionModel?: string | null;
  judgeModel?: string | null;
  passThreshold?: number | null;
}

/** Resolved settings for one build; reused by every attempt and resume. */
export interface BuildState {
  description: string;
  exampleInput: string | null;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  passThreshold: number;
}

export interface AttemptCandidate {
  name: string;
  key: string;
  description: string;
  /** Portable definition returned to the client and used when saving. */
  definition: Record<string, unknown>;
  /** Normalized numeric-id graph used by the simulator and flowchart. */
  preview: Record<string, unknown>;
  testInput: string;
  expected: Record<string, unknown>;
  warnings: string[];
}

export interface AttemptRecord {
  attempt: number;
  createdAt: string;
  model: string;
  thinking: string;
  raw: string;
  candidate: AttemptCandidate | null;
  validationErrors: string[];
  passed: boolean | null;
  score: number | null;
  output: string | null;
  toolCalls: string[];
  steps: unknown[];
  metrics: unknown[];
  error: string | null;
  feedback: string | null;
}

export interface SubflowBuildResult {
  name: string;
  key: string;
  description: string;
  definition: Record<string, unknown>;
  preview: Record<string, unknown> | null;
  testInput: string;
  expected: Record<string, unknown>;
  passed: boolean;
  score: number;
  output: string;
  toolCalls: string[];
  steps: unknown[];
  metrics: unknown[];
  warnings: string[];
  error: string | null;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  attempt: number;
}

export interface SaveGeneratedSubflowInput {
  name: string;
  key?: string | null;
  description?: string | null;
  definition: unknown;
}

const BUILD_AGENT = "Subflow builder";

function badInput(message: string): never {
  throw new GraphQLError(message, {
    extensions: { code: "BAD_USER_INPUT" },
  });
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function stripFences(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return match?.[1] ?? trimmed;
}

function stringList(value: unknown): string[] {
  return Array.isArray(value)
    ? value
        .map((item) => (typeof item === "string" ? item.trim() : ""))
        .filter(Boolean)
    : [];
}

function compactToolCatalog() {
  return listToolDefinitions().map((tool) => ({
    key: tool.key,
    name: tool.name,
    description: tool.description,
    inputs: Object.fromEntries(
      Object.entries(tool.inputSchema.properties).map(([key, property]) => [
        key,
        property.enum?.length
          ? `${property.type} (${property.enum.join(" | ")})`
          : property.type,
      ]),
    ),
    required: tool.inputSchema.required ?? [],
  }));
}

function finderToolCatalog() {
  return listToolDefinitions()
    .filter((tool) => tool.key.startsWith("find_"))
    .map((tool) => `${tool.key}: ${tool.description}`);
}

function candidateToolSequence(candidate: AttemptCandidate): string[] {
  const tasks = Array.isArray(candidate.preview.tasks)
    ? candidate.preview.tasks
    : [];
  return tasks
    .map(asRecord)
    .filter((task): task is Record<string, unknown> => task != null)
    .filter((task) => task.type === "tool")
    .map((task) => String(task.toolKey ?? "prompt"));
}

function candidateTaskLine(candidate: AttemptCandidate): string {
  const tasks = Array.isArray(candidate.definition.tasks)
    ? candidate.definition.tasks
    : [];
  return tasks
    .map(asRecord)
    .filter((task): task is Record<string, unknown> => task != null)
    .map((task) => {
      const key = String(task.key ?? task.id ?? "?");
      if (task.type === "tool") return `${key}(${String(task.toolKey ?? "prompt")})`;
      if (task.type === "decision") return `${key}(decision)`;
      return `${key}(${String(task.type ?? "?")})`;
    })
    .join(" -> ");
}

function summarizeAttempt(record: AttemptRecord): string {
  const lines = [`Attempt ${record.attempt}:`];
  if (record.candidate) {
    lines.push(`  tasks: ${candidateTaskLine(record.candidate)}`);
    lines.push(`  expected tool calls: ${
      stringList(record.candidate.expected.toolCalls).join(" -> ") || "(none)"
    }`);
    if (record.validationErrors.length === 0) {
      lines.push("  validation: passed");
    }
  }
  if (record.validationErrors.length > 0) {
    lines.push(`  validation errors: ${record.validationErrors.join(" | ")}`);
  }
  if (record.score != null) {
    lines.push(
      `  score: ${Math.round(record.score * 100)}%${
        record.passed == null ? "" : record.passed ? " (passed)" : " (failed)"
      }`,
    );
  }
  if (record.feedback) {
    lines.push(`  problems to fix: ${record.feedback}`);
  }
  return lines.join("\n");
}

function buildPrompt(input: {
  state: BuildState;
  history: AttemptRecord[];
  attempt: number;
}): string {
  const { state, history, attempt } = input;
  const finders = finderToolCatalog();

  return [
    "You design a reusable Rolodex subflow from a user's description.",
    "Return ONLY a JSON object. No Markdown fences, no commentary.",
    "",
    "Required JSON shape:",
    `{
  "name": "Short human name",
  "key": "slug-like-key",
  "description": "One sentence describing the task",
  "test": {
    "input": "A concrete user request that exercises the flow",
    "expected": {
      "toolCalls": ["tool_key", "tool_key"],
      "goal": "What the finished run must achieve",
      "finalContains": ["optional exact substring"]
    }
  },
  "definition": {
    "format": "rolodex-subflow",
    "version": 2,
    "name": "Short human name",
    "key": "slug-like-key",
    "definitionVersion": 1,
    "tasks": [],
    "decisions": []
  }
}`,
    "",
    "Task object:",
    `{
  "key": "task-1",
  "name": "Human task name",
  "type": "tool" | "decision" | "userDecision",
  "toolKey": "tool_key or null",
  "toolConfig": {},
  "toolOutputType": "normal",
  "fallbackTaskId": "task-2 or null",
  "onTrueTaskId": "task-x or null",
  "onFalseTaskId": "task-y or null",
  "joinTaskId": null,
  "decisionId": "decision key or null",
  "decisionStateConfig": { "mode": "none", "paths": [] },
  "taskResults": [
    { "type": "choice", "option": "option label", "resultTaskId": "task-x", "appendState": false }
  ],
  "userDecisionOptions": []
}`,
    "",
    "Decision object (referenced by task.decisionId):",
    `{
  "key": "intent",
  "name": "Decision name",
  "type": "choice",
  "decisionPremise": "Task",
  "instruction": "What is the user asking?",
  "options": ["Option A", "Option B"],
  "optionDescriptions": ["...", "..."]
}`,
    "",
    "Rules:",
    "- Use only tools from the catalog below.",
    "- Every task reference must use the task's `key` (fallbackTaskId, onTrueTaskId, onFalseTaskId, taskResults[].resultTaskId, entryTaskId, exits[].sourceTaskId).",
    "- A decision task must map every option in its decision to a taskResults entry that has a resultTaskId.",
    "- Prefer a decision task for intent classification, then tool/prompt tasks for each branch.",
    "- Chain ordinary steps with fallbackTaskId.",
    "- Use `if` with `toolConfig.where` and onTrueTaskId/onFalseTaskId for boolean branches.",
    "- Include a final `prompt` tool task that writes a short human-readable answer, or an `end_flow` task with includeState true.",
    "- For a `prompt` tool task, put the actual request in toolConfig.prompt and include `{{state}}` (for example `\"Answer this request:\\n{{state}}\"`). Without `{{state}}` the model never sees the user's input.",
    "- `toolConfig` must match the tool's declared inputs and types. Templates such as `{{todo.name}}` are allowed in string values.",
    "- The test input must be one concrete request, not a description of a class of requests.",
    "- The expected toolCalls must be the tool keys the flow should invoke, in order.",
    "- The goal must be a single sentence a judge can verify.",
    "",
    "Special case — context gathering:",
    "- When the description asks to gather or find context before anything else (related files, folders, todos, categories, or 'everything relevant'), build a linear chain that runs every relevant finder. Never replace a finder with a generic prompt task.",
    ...finders.map((line) => `  * ${line}`),
    "- Use the list finders when several related items are wanted and the singular finders when exactly one item is wanted. If the description says 'all related files, folders and todos', include find_files, find_folders and find_todos; include find_category too when categories matter.",
    "- Each finder appends matches to tool state: find_todos -> { todos }, find_files -> { files }, find_folders -> { folders }, find_todo -> { todo }, find_file -> { file }, find_folder -> { folder }, find_category -> { category }.",
    "- Chain the finders with fallbackTaskId in the order the description lists them so every finder runs. Finish with append_state (or end_flow with includeState true) so the gathered context stays available to later workflows.",
    "- Make the test expected toolCalls list every finder in the chain, in order.",
    "",
    `User description:\n${state.description}`,
    state.exampleInput
      ? `Example request to use as the test input:\n${state.exampleInput}`
      : "",
    history.length > 0
      ? [
          "",
          `You already made ${history.length} attempt(s). Use that knowledge now. Keep everything that worked, fix every listed problem, and do not repeat a rejected definition.`,
          ...history.map(summarizeAttempt),
          "",
          `This is attempt ${attempt}. Return the full corrected JSON.`,
        ].join("\n")
      : "",
    "",
    `Tool catalog:\n${JSON.stringify(compactToolCatalog())}`,
  ]
    .filter(Boolean)
    .join("\n");
}

type ThinkingSink = (chunk: { thinking: string; output: string }) => void;

/**
 * Streams one generation call. Thinking and visible output are forwarded as
 * deltas so the client can render the chain of thought while it is produced.
 */
async function generateAttempt(input: {
  state: BuildState;
  history: AttemptRecord[];
  attempt: number;
  onThinking: ThinkingSink;
}): Promise<{ thinking: string; raw: string }> {
  const prompt = buildPrompt(input);
  const model = input.state.generationModel;

  let stream: AsyncIterable<{ thinking?: string; response?: string }>;
  try {
    const client = await getOllamaClient();
    const keepAlive = await getOllamaKeepAlive();
    stream = await client.generate({
      model,
      prompt,
      format: "json",
      stream: true,
      think: true,
      options: { temperature: 0.2 },
      ...(keepAlive !== undefined ? { keep_alive: keepAlive } : {}),
    });
  } catch (err) {
    throw new Error(
      `could not call "${model}": ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  let thinking = "";
  let raw = "";
  let pendingThinking = "";
  let pendingOutput = "";
  let lastEmit = 0;

  const flush = () => {
    if (!pendingThinking && !pendingOutput) return;
    input.onThinking({
      thinking: pendingThinking,
      output: pendingOutput,
    });
    pendingThinking = "";
    pendingOutput = "";
    lastEmit = Date.now();
  };

  try {
    for await (const part of stream) {
      const thought = part.thinking ?? "";
      const text = part.response ?? "";
      if (thought) {
        thinking += thought;
        pendingThinking += thought;
      }
      if (text) {
        raw += text;
        pendingOutput += text;
      }
      if (Date.now() - lastEmit > 250) flush();
    }
  } catch (err) {
    flush();
    throw new Error(
      `"${model}" stopped mid-response: ${
        err instanceof Error ? err.message : String(err)
      }`,
    );
  }
  flush();
  return { thinking, raw };
}

export function parseBuild(
  raw: unknown,
  input: BuildSubflowInput,
): {
  name: string;
  key: string;
  description: string;
  test: {
    input: string;
    expected: Record<string, unknown>;
  };
  definition: Record<string, unknown>;
} {
  const root = asRecord(raw);
  if (!root) throw new Error("the response must be a JSON object");

  const name = asString(root.name) ?? input.description.trim().slice(0, 80);
  const key = normaliseKey(asString(root.key) ?? name) || "generated-subflow";
  const description =
    asString(root.description) ?? input.description.trim().slice(0, 240);
  const definition = asRecord(root.definition);
  if (!definition) throw new Error("definition must be an object");

  const tasks = Array.isArray(definition.tasks) ? definition.tasks : [];
  if (tasks.length === 0) throw new Error("definition.tasks must not be empty");

  // "textPrompt" is a legacy read-model type; runnable prompt steps are tool
  // tasks with toolKey "prompt". Models also sometimes use a bare tool key
  // such as "end_flow" as the task type; fold those into tool tasks.
  const taskTypes = new Set(["decision", "tool", "userDecision", "input"]);
  const normalizedTasks = tasks.map((value) => {
    const task = asRecord(value);
    if (!task) return value;
    if (task.type === "textPrompt") {
      return { ...task, type: "tool", toolKey: "prompt" };
    }
    if (typeof task.type === "string" && !taskTypes.has(task.type)) {
      if (getToolDefinition(task.type)) {
        return {
          ...task,
          type: "tool",
          toolKey:
            typeof task.toolKey === "string" && task.toolKey.trim()
              ? task.toolKey
              : task.type,
        };
      }
    }
    if (
      (task.type === "tool" || task.type == null) &&
      (task.toolKey == null || task.toolKey === "")
    ) {
      return { ...task, type: "tool", toolKey: "prompt" };
    }
    return value;
  });

  const file: Record<string, unknown> = {
    ...definition,
    format: "rolodex-subflow",
    version: 2,
    name,
    key,
    definitionVersion: 1,
    tasks: normalizedTasks,
  };

  const taskRecords = normalizedTasks
    .map(asRecord)
    .filter((task): task is Record<string, unknown> => task != null);
  const firstKey = asString(taskRecords[0]?.key);
  const lastKey = asString(taskRecords[taskRecords.length - 1]?.key);
  if (file.entryTaskId == null && firstKey) file.entryTaskId = firstKey;
  if (!Array.isArray(file.exits) || file.exits.length === 0) {
    if (lastKey) {
      file.exits = [
        { id: "out", name: "Out", sourceTaskId: lastKey, sourceHandle: null },
      ];
    }
  }

  const test = asRecord(root.test);
  const expected = asRecord(test?.expected) ?? {};
  const toolCalls = stringList(expected.toolCalls);
  const goal = asString(expected.goal);
  const finalContains = stringList(expected.finalContains);

  return {
    name,
    key,
    description,
    test: {
      input:
        asString(input.exampleInput) ??
        asString(test?.input) ??
        input.description.trim(),
      expected: {
        ...(toolCalls.length > 0 ? { toolCalls } : {}),
        ...(goal ? { goal } : {}),
        ...(finalContains.length > 0 ? { finalContains } : {}),
      },
    },
    definition: file,
  };
}

function validateGeneratedDefinition(definition: unknown): void {
  const record = asRecord(definition);
  if (!record) throw new Error("normalized definition must be an object");
  const tasks = Array.isArray(record.tasks) ? record.tasks : [];
  const decisions = Array.isArray(record.decisions) ? record.decisions : [];

  const allowedTypes = new Set(["decision", "tool", "userDecision", "input"]);
  const decisionById = new Map<number, Record<string, unknown>>();
  for (const value of decisions) {
    const decision = asRecord(value);
    if (!decision || typeof decision.id !== "number") continue;
    decisionById.set(decision.id, decision);
    if (
      decision.type != null &&
      !["choice", "score", "noul"].includes(String(decision.type))
    ) {
      throw new Error(
        `decision "${String(decision.name ?? decision.id)}" has an invalid type`,
      );
    }
  }

  for (const value of tasks) {
    const task = asRecord(value);
    if (!task) continue;
    const label = String(task.name ?? task.id ?? "task");

    if (!allowedTypes.has(String(task.type))) {
      throw new Error(
        `task "${label}" has unsupported type "${String(task.type)}"`,
      );
    }

    if (task.type === "tool" || task.type === "textPrompt") {
      const toolKey =
        typeof task.toolKey === "string" && task.toolKey.trim()
          ? task.toolKey.trim()
          : "prompt";
      const tool = getToolDefinition(toolKey);
      if (!tool) throw new Error(`task "${label}" uses unknown tool "${toolKey}"`);
      if (
        task.toolOutputType != null &&
        !(tool.outputTypes ?? ["normal"]).includes(task.toolOutputType as never)
      ) {
        throw new Error(
          `task "${label}" uses unsupported output type "${String(task.toolOutputType)}"`,
        );
      }
      validateToolConfig(tool, asRecord(task.toolConfig) ?? null);
    }

    if (task.type === "decision") {
      if (typeof task.decisionId !== "number") {
        throw new Error(`decision task "${label}" has no decision`);
      }
      const decision = decisionById.get(task.decisionId);
      if (!decision) {
        throw new Error(`decision task "${label}" references an unknown decision`);
      }
      const options = Array.isArray(decision.options)
        ? decision.options
            .map((option) => (typeof option === "string" ? option : ""))
            .filter(Boolean)
        : [];
      const results = Array.isArray(task.taskResults) ? task.taskResults : [];
      for (const option of options) {
        const hasTarget = results.some((value) => {
          const result = asRecord(value);
          return (
            result != null &&
            String(result.option ?? "").trim().toLowerCase() ===
              option.trim().toLowerCase() &&
            typeof result.resultTaskId === "number"
          );
        });
        if (!hasTarget) {
          throw new Error(
            `decision task "${label}" has no target for option "${option}"`,
          );
        }
      }
    }
  }
}

/**
 * Prompt tasks are only useful when the user's request reaches the model. A
 * generated `prompt` tool often contains just an instruction such as "Answer
 * the question", so append the state placeholder when it is missing. This is
 * a deterministic correction, not an extra model call.
 */
function ensurePromptState(definition: Record<string, unknown>): void {
  const tasks = Array.isArray(definition.tasks) ? definition.tasks : [];
  for (const value of tasks) {
    const task = asRecord(value);
    if (!task || task.type !== "tool" || task.toolKey !== "prompt") continue;
    const config = asRecord(task.toolConfig);
    if (!config) continue;
    const prompt = asString(config.prompt);
    if (!prompt) continue;
    if (config.useToolState === true) continue;
    if (/\{\{\s*(state|input|text)\s*\}\}/.test(prompt)) continue;
    config.prompt = `${prompt}\n\n{{state}}`;
  }
}

function normalizeCandidate(
  raw: unknown,
  input: BuildSubflowInput,
): AttemptCandidate {
  const parsed = parseBuild(raw, input);
  ensurePromptState(parsed.definition);
  const normalized = normalizeFileDefinition(parsed.definition);
  const problems = graphProblems(normalized.definition);
  if (problems.length > 0) throw new Error(problems.join(" "));
  validateGeneratedDefinition(normalized.definition);

  return {
    name: parsed.name,
    key: parsed.key,
    description: parsed.description,
    definition: parsed.definition,
    preview: normalized.definition,
    testInput: parsed.test.input,
    expected: parsed.test.expected,
    warnings: normalized.warnings,
  };
}

function metricFeedback(metrics: unknown[], threshold: number): string[] {
  const problems: string[] = [];

  for (const value of metrics) {
    const metric = asRecord(value);
    if (!metric) continue;
    const name = String(metric.metric ?? "metric");
    const score = asNumber(metric.score);
    if (score != null && score >= threshold) continue;

    const parts = [
      `${name} scored ${
        score == null ? "unknown" : `${Math.round(score * 100)}%`
      } (needs ${Math.round(threshold * 100)}%)`,
    ];
    const reason = asString(metric.reason);
    if (reason) parts.push(reason);

    const details = asRecord(metric.details);
    if (details) {
      const missing = stringList(details.missing);
      if (missing.length > 0) parts.push(`missing: ${missing.join(", ")}`);
      const expected = stringList(details.expected);
      const actual = stringList(details.actual);
      if (expected.length > 0) parts.push(`expected: ${expected.join(" -> ")}`);
      if (actual.length > 0) parts.push(`actual: ${actual.join(" -> ")}`);
    }
    problems.push(parts.join(" — "));
  }

  return problems;
}

function buildScoreFeedback(input: {
  score: number;
  passThreshold: number;
  error: string | null;
  metrics: unknown[];
  toolCalls: string[];
  candidate: AttemptCandidate;
}): string {
  const expected = stringList(input.candidate.expected.toolCalls);
  const failing = metricFeedback(input.metrics, input.passThreshold);
  const lines = [
    `attempt scored ${Math.round(input.score * 100)}% overall, but every metric must reach ${Math.round(
      input.passThreshold * 100,
    )}%.`,
  ];
  if (expected.length > 0) {
    lines.push(`expected tool calls: ${expected.join(" -> ")}`);
  }
  if (input.toolCalls.length > 0) {
    lines.push(`actual tool calls: ${input.toolCalls.join(" -> ")}`);
  }
  if (input.error) lines.push(input.error);
  lines.push(
    ...(failing.length > 0
      ? failing
      : ["the scorer failed without reporting a specific metric"]),
  );
  return lines.join("\n");
}

interface ScoredAttempt {
  passed: boolean;
  score: number;
  output: string;
  toolCalls: string[];
  steps: unknown[];
  metrics: unknown[];
  warnings: string[];
  error: string | null;
}

async function simulateAndScore(input: {
  userId: number;
  definition: Record<string, unknown>;
  test: { input: string; expected: Record<string, unknown> };
  key: string;
  name: string;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  passThreshold: number;
}): Promise<ScoredAttempt> {
  try {
    const generator = await createOllamaTextGenerator(input.generationModel);
    const chooser = await createOllamaDecisionChooser(input.decisionModel);
    const agent = createLiveAgent(generator, chooser);
    const { simulateFlow } = await import("@repo/evaluation");
    const toolRunner = createEvaluationToolRunner({
      userId: input.userId,
      generationModel: input.generationModel,
      decisionModel: input.decisionModel,
    });
    const started = Date.now();
    const simulated = await simulateFlow({
      definition: input.definition as FlowDefinition,
      input: input.test.input,
      agent,
      toolRunner,
    });

    const output =
      simulated.output.trim() ||
      simulated.state.trim() ||
      (simulated.toolCalls.length > 0
        ? `Called ${simulated.toolCalls.join(" -> ")}`
        : "");
    const actual: CaseActual = {
      output,
      toolCalls: simulated.toolCalls,
      decisionAnswers: simulated.decisionAnswers,
      steps: simulated.steps,
      warnings: simulated.warnings,
      latencyMs: Date.now() - started,
    };

    const expected =
      input.test.expected.toolCalls == null &&
      input.test.expected.goal == null &&
      input.test.expected.finalContains == null
        ? { goal: input.test.input }
        : input.test.expected;

    const dataset: EvalDataset = {
      name: "subflow-build",
      target: { kind: "flow", key: input.key },
      cases: [
        {
          id: "build",
          name: input.name,
          input: input.test.input,
          expected: expected as EvalDataset["cases"][number]["expected"],
        },
      ],
    };

    const judge = await createOllamaJudge({ model: input.judgeModel });
    const run = await runEvaluation({
      dataset,
      executor: { run: async () => actual },
      metricProvider: createNativeMetricProvider(judge),
      judgeModel: input.judgeModel,
      generationModel: input.generationModel,
      passThreshold: input.passThreshold,
    });

    const result = run.results[0];
    return {
      passed: result?.passed === true,
      score: run.summary.overallScore,
      output,
      toolCalls: simulated.toolCalls,
      steps: simulated.steps,
      metrics: result?.metrics ?? [],
      warnings: simulated.warnings,
      error: result?.error ?? simulated.error ?? null,
    };
  } catch (err) {
    return {
      passed: false,
      score: 0,
      output: "",
      toolCalls: [],
      steps: [],
      metrics: [],
      warnings: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

function resultFromAttempt(
  state: BuildState,
  record: AttemptRecord,
): SubflowBuildResult | null {
  const candidate = record.candidate;
  if (!candidate) return null;
  return {
    name: candidate.name,
    key: candidate.key,
    description: candidate.description,
    definition: candidate.definition,
    preview: candidate.preview,
    testInput: candidate.testInput,
    expected: candidate.expected,
    passed: record.passed === true,
    score: record.score ?? 0,
    output: record.output ?? "",
    toolCalls: record.toolCalls,
    steps: record.steps,
    metrics: record.metrics,
    warnings: candidate.warnings,
    error: record.error,
    generationModel: state.generationModel,
    decisionModel: state.decisionModel,
    judgeModel: state.judgeModel,
    attempt: record.attempt,
  };
}

/** Picks the highest-scoring candidate from every attempt so far. */
function bestAttempt(history: AttemptRecord[]): AttemptRecord | null {
  let best: AttemptRecord | null = null;
  for (const record of history) {
    if (!record.candidate) continue;
    if (
      best == null ||
      (record.score ?? -1) > (best.score ?? -1) ||
      ((record.score ?? -1) === (best.score ?? -1) &&
        record.attempt > best.attempt)
    ) {
      best = record;
    }
  }
  return best;
}

function asErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

/**
 * Runs every remaining attempt on a build job. Attempts stop early on a pass.
 * When the allowance is used up the job waits for the user to continue it.
 */
export async function runBuildJob(job: SubflowBuildJob): Promise<void> {
  const state = job.state;

  try {
    while (job.status === "running" && job.attemptsUsed < job.maxAttempts) {
      const attempt = job.attemptsUsed + 1;
      job.attemptsUsed = attempt;

      appendBuildEvent(job, {
        kind: "attempt_started",
        attempt,
        message: `Attempt ${attempt} of ${job.maxAttempts}: asking ${state.generationModel} to draft the subflow.`,
      });

      let thinking = "";
      let raw = "";
      try {
        const generated = await generateAttempt({
          state,
          history: job.history,
          attempt,
          onThinking: ({ thinking: thoughtDelta, output }) => {
            appendBuildEvent(job, {
              kind: "thinking",
              attempt,
              thinking: thoughtDelta,
              detail: output ? { output } : null,
              message: "The model is thinking…",
            });
          },
        });
        thinking = generated.thinking;
        raw = generated.raw;
      } catch (err) {
        const message = asErrorMessage(err);
        const record: AttemptRecord = {
          attempt,
          createdAt: new Date().toISOString(),
          model: state.generationModel,
          thinking,
          raw,
          candidate: null,
          validationErrors: [message],
          passed: false,
          score: 0,
          output: null,
          toolCalls: [],
          steps: [],
          metrics: [],
          error: message,
          feedback: message,
        };
        job.history.push(record);
        appendBuildEvent(job, {
          kind: "validation_failed",
          attempt,
          message: `Attempt ${attempt} could not produce a response: ${message}`,
          detail: { errors: [message] },
        });
        continue;
      }

      appendBuildEvent(job, {
        kind: "generated",
        attempt,
        message: `Attempt ${attempt} produced ${raw.length.toLocaleString()} characters of JSON. Validating it now.`,
        detail: { raw },
      });

      let candidate: AttemptCandidate | null = null;
      let validationErrors: string[] = [];
      try {
        candidate = normalizeCandidate(JSON.parse(stripFences(raw)), state);
      } catch (err) {
        validationErrors = [asErrorMessage(err)];
      }

      if (!candidate) {
        const feedback = validationErrors.join("\n");
        const record: AttemptRecord = {
          attempt,
          createdAt: new Date().toISOString(),
          model: state.generationModel,
          thinking,
          raw,
          candidate: null,
          validationErrors,
          passed: false,
          score: 0,
          output: null,
          toolCalls: [],
          steps: [],
          metrics: [],
          error: feedback,
          feedback,
        };
        job.history.push(record);
        appendBuildEvent(job, {
          kind: "validation_failed",
          attempt,
          message: `Attempt ${attempt} failed validation:\n${feedback}`,
          detail: { errors: validationErrors },
        });
        continue;
      }

      appendBuildEvent(job, {
        kind: "validation_passed",
        attempt,
        message: `Attempt ${attempt} is structurally valid. Running it in the simulator.`,
        detail: {
          warnings: candidate.warnings,
          toolCalls: candidateToolSequence(candidate),
        },
      });

      const scored = await simulateAndScore({
        userId: job.userId,
        definition: candidate.preview,
        test: { input: candidate.testInput, expected: candidate.expected },
        key: candidate.key,
        name: candidate.name,
        generationModel: state.generationModel,
        decisionModel: state.decisionModel,
        judgeModel: state.judgeModel,
        passThreshold: state.passThreshold,
      });

      for (const warning of scored.warnings) {
        if (!candidate.warnings.includes(warning)) {
          candidate.warnings.push(warning);
        }
      }

      const feedback = scored.passed
        ? null
        : buildScoreFeedback({
            score: scored.score,
            passThreshold: state.passThreshold,
            error: scored.error,
            metrics: scored.metrics,
            toolCalls: scored.toolCalls,
            candidate,
          });

      const record: AttemptRecord = {
        attempt,
        createdAt: new Date().toISOString(),
        model: state.generationModel,
        thinking,
        raw,
        candidate,
        validationErrors: [],
        passed: scored.passed,
        score: scored.score,
        output: scored.output,
        toolCalls: scored.toolCalls,
        steps: scored.steps,
        metrics: scored.metrics,
        error: scored.error,
        feedback,
      };
      job.history.push(record);
      const result = resultFromAttempt(state, record);

      appendBuildEvent(job, {
        kind: "scored",
        attempt,
        message: scored.passed
          ? `Attempt ${attempt} passed with ${Math.round(scored.score * 100)}%.`
          : `Attempt ${attempt} scored ${Math.round(scored.score * 100)}%, below the ${Math.round(
              state.passThreshold * 100,
            )}% threshold.`,
        detail: {
          passed: scored.passed,
          score: scored.score,
          toolCalls: scored.toolCalls,
          metrics: scored.metrics,
          output: scored.output,
          feedback,
        },
        result: scored.passed ? result : null,
      });

      if (scored.passed && result) {
        setBuildStatus(job, "completed", result);
        appendBuildEvent(job, {
          kind: "completed",
          attempt,
          message: `The subflow succeeded on attempt ${attempt}.`,
          result,
        });
        return;
      }

      if (feedback) {
        appendBuildEvent(job, {
          kind: "retry",
          attempt,
          message: `Retrying with the feedback from attempt ${attempt}:\n${feedback}`,
          detail: { feedback },
        });
      }
    }

    const best = bestAttempt(job.history);
    const result = best ? resultFromAttempt(state, best) : null;
    setBuildStatus(job, "awaiting_continuation", result);
    appendBuildEvent(job, {
      kind: "awaiting_continuation",
      attempt: job.attemptsUsed,
      message: `Used all ${job.attemptsUsed} attempts without reaching the threshold. The best attempt is shown below; continue trying to grant ${CONTINUE_BUILD_ATTEMPTS} more attempts.`,
      detail: { bestAttempt: best?.attempt ?? null },
      result,
    });
  } catch (err) {
    const message = asErrorMessage(err);
    setBuildStatus(job, "failed", null);
    appendBuildEvent(job, {
      kind: "failed",
      message: `${BUILD_AGENT}: ${message}`,
    });
  }
}

async function resolveBuildState(
  userId: number,
  input: BuildSubflowInput,
): Promise<BuildState> {
  const description = input.description?.trim() ?? "";
  if (!description) badInput("description is required");

  const generationModel = resolveGenerationModel(
    input.generationModel ?? (await getModelForUser(userId)),
  );
  const decisionModel =
    input.decisionModel?.trim() ||
    (await getDecisionModelForUser(userId)) ||
    DEFAULT_DECISION_MODEL;
  // Prefer an explicit judge. Falling back to the generation model keeps the
  // feature usable on a machine without the default judge installed.
  const judgeModel = input.judgeModel?.trim() || generationModel;
  const passThreshold = Math.min(1, Math.max(0, input.passThreshold ?? 0.5));

  return {
    description,
    exampleInput: asString(input.exampleInput),
    generationModel,
    decisionModel,
    judgeModel,
    passThreshold,
  };
}

/** Creates a build job and starts working on it in the background. */
export async function startSubflowBuildJob(
  userId: number,
  input: BuildSubflowInput,
): Promise<SubflowBuildJob> {
  const state = await resolveBuildState(userId, input);
  const job = createBuildJob(userId, state, DEFAULT_BUILD_ATTEMPTS);
  appendBuildEvent(job, {
    kind: "started",
    message: `Build started with up to ${DEFAULT_BUILD_ATTEMPTS} attempts.`,
  });
  void runBuildJob(job);
  return job;
}

/** Grants more attempts to an exhausted build and resumes it. */
export async function continueSubflowBuildJob(
  userId: number,
  jobId: string,
  extraAttempts?: number | null,
): Promise<SubflowBuildJob> {
  const job = getOwnedBuildJob(jobId, userId);
  if (!job) badInput("build not found");
  if (job.status === "running") {
    badInput("this build is already running");
  }
  if (job.status === "completed") {
    badInput("this build already succeeded; start a new build to change it");
  }

  const requested = Math.trunc(extraAttempts ?? CONTINUE_BUILD_ATTEMPTS);
  const extra = Math.min(CONTINUE_BUILD_ATTEMPTS, Math.max(1, requested));
  const nextMax = Math.min(MAX_BUILD_ATTEMPTS, job.maxAttempts + extra);
  if (nextMax <= job.attemptsUsed) {
    badInput(`this build cannot exceed ${MAX_BUILD_ATTEMPTS} attempts`);
  }

  reopenBuildJob(job, nextMax);
  appendBuildEvent(job, {
    kind: "continued",
    attempt: job.attemptsUsed,
    message: `Continuing: ${nextMax - job.attemptsUsed} more attempt(s) available.`,
  });
  void runBuildJob(job);
  return job;
}

/**
 * Synchronous compatibility wrapper. It creates a job, waits for the loop to
 * settle, and returns the final result. The UI uses the job/subscription API
 * so it can render attempts live.
 */
export async function buildSubflowFromDescription(
  userId: number,
  input: BuildSubflowInput,
): Promise<SubflowBuildResult> {
  const state = await resolveBuildState(userId, input);
  const job = createBuildJob(userId, state, DEFAULT_BUILD_ATTEMPTS);
  await runBuildJob(job).catch(() => undefined);
  if (job.result) return job.result;
  const lastError =
    [...job.history].reverse().find((record) => record.error)?.error ??
    "the model did not return a usable subflow";
  throw new GraphQLError(`${BUILD_AGENT}: ${lastError}`, {
    extensions: { code: "BAD_MODEL_OUTPUT" },
  });
}

async function uniqueSubflowKey(base: string): Promise<string> {
  const clean = normaliseKey(base) || "generated-subflow";
  let candidate = clean;
  for (let suffix = 2; suffix < 10_000; suffix += 1) {
    const [row] = await db
      .select({ id: subflows.id })
      .from(subflows)
      .where(eq(subflows.key, candidate))
      .limit(1);
    if (!row) return candidate;
    candidate = `${clean}-${suffix}`;
  }
  throw new Error("could not allocate a unique subflow key");
}

/** Saves a previously built definition as a loose subflow in the library. */
export async function saveGeneratedSubflow(
  userId: number,
  input: SaveGeneratedSubflowInput,
) {
  const name = input.name?.trim() ?? "";
  if (!name) badInput("name is required");

  const record = asRecord(input.definition);
  if (!record) badInput("definition must be an object");
  if (record.format !== "rolodex-subflow") {
    badInput('definition.format must be "rolodex-subflow"');
  }
  const tasks = Array.isArray(record.tasks) ? record.tasks : [];
  if (tasks.length === 0) badInput("definition.tasks must not be empty");

  const normalized = normalizeFileDefinition({
    ...record,
    name,
    key: normaliseKey(input.key ?? name) || "generated-subflow",
  });
  const problems = graphProblems(normalized.definition);
  if (problems.length > 0) badInput(problems.join(" "));
  validateGeneratedDefinition(normalized.definition);

  const key = await uniqueSubflowKey(input.key || name);
  const saved = await importSubflowFile(userId, {
    ...record,
    name,
    key,
  });
  const subflow = await loadSubflow(saved.subflowId);
  if (!subflow) throw new Error("failed to load the saved subflow");
  return subflow;
}
