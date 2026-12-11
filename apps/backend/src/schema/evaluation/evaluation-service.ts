import { GraphQLError } from "graphql";
import { and, desc, eq, inArray, lte, or, sql } from "drizzle-orm";
import {
  db,
  decisions as decisionsTable,
  evalCaseResults,
  evalRuns,
  evaluationAttachments,
  evaluations,
  standardFlows,
  standardFlowVersions,
  tasks as tasksTable,
} from "@repo/db";
import { listFileEntries } from "@repo/tools/tools/file/services/entry";
import { getCatalogFlows } from "../task/standardFlow/catalog-store";

export type EvaluationRow = typeof evaluations.$inferSelect;
export type EvalRunRow = typeof evalRuns.$inferSelect;
export type EvalCaseResultRow = typeof evalCaseResults.$inferSelect;
export type EvaluationAttachmentRow = typeof evaluationAttachments.$inferSelect;
export type EvaluationAttachmentSummary = Omit<
  EvaluationAttachmentRow,
  "content"
>;

export type EvaluationTargetKind = "prompt" | "decision" | "flow";
export type EvaluationAutoRunFrequency = "hourly" | "daily" | "weekly";

export interface EvaluationInput {
  name: string;
  description?: string | null;
  targetKind: EvaluationTargetKind;
  targetKey: string;
  targetName?: string | null;
  targetVersion?: number | null;
  state?: string | null;
  toolConfig?: unknown;
  fileIds?: number[] | null;
  todos?: unknown;
  expected?: unknown;
  generationModel?: string | null;
  decisionModel?: string | null;
  judgeModel?: string | null;
  passThreshold?: number | null;
  autoRunEnabled?: boolean | null;
  autoRunFrequency?: EvaluationAutoRunFrequency | null;
  autoRunHour?: number | null;
  autoRunWeekday?: number | null;
}

export interface EvaluationTargetOption {
  targetKind: EvaluationTargetKind;
  key: string;
  name: string;
  description: string;
  targetVersion: number | null;
  options: string[] | null;
}

export interface EvaluationFileOption {
  id: number;
  name: string;
  path: string;
  fileType: string | null;
}

export interface EvaluationStats {
  totalEvaluations: number;
  scheduledEvaluations: number;
  totalRuns: number;
  completedRuns: number;
  failedRuns: number;
  passRate: number;
  averageScore: number;
  lastRunAt: Date | null;
  recentRuns: EvalRunRow[];
}

const TARGET_KINDS: readonly EvaluationTargetKind[] = [
  "prompt",
  "decision",
  "flow",
];
const AUTO_RUN_FREQUENCIES: readonly EvaluationAutoRunFrequency[] = [
  "hourly",
  "daily",
  "weekly",
];

function badInput(message: string): never {
  throw new GraphQLError(message, {
    extensions: { code: "BAD_USER_INPUT" },
  });
}

function requiredText(value: string | null | undefined, field: string): string {
  const text = value?.trim() ?? "";
  if (!text) badInput(`${field} is required`);
  return text;
}

function parseTargetKind(value: string): EvaluationTargetKind {
  if (!TARGET_KINDS.includes(value as EvaluationTargetKind)) {
    badInput(`targetKind must be one of ${TARGET_KINDS.join(", ")}`);
  }
  return value as EvaluationTargetKind;
}

function parseAutoRunFrequency(
  value: string | null | undefined,
): EvaluationAutoRunFrequency {
  if (!value) return "daily";
  if (!AUTO_RUN_FREQUENCIES.includes(value as EvaluationAutoRunFrequency)) {
    badInput(
      `autoRunFrequency must be one of ${AUTO_RUN_FREQUENCIES.join(", ")}`,
    );
  }
  return value as EvaluationAutoRunFrequency;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** Resolves the selected target and returns a display label for it. */
async function resolveTarget(
  kind: EvaluationTargetKind,
  key: string,
  version: number | null | undefined,
): Promise<{ targetName: string; targetVersion: number | null }> {
  if (kind === "decision") {
    const numeric = Number(key);
    const [row] = Number.isInteger(numeric)
      ? await db
          .select({ name: decisionsTable.name })
          .from(decisionsTable)
          .where(eq(decisionsTable.id, numeric))
          .limit(1)
      : await db
          .select({ name: decisionsTable.name })
          .from(decisionsTable)
          .where(eq(decisionsTable.name, key))
          .limit(1);
    if (!row) badInput(`decision "${key}" does not exist`);
    return { targetName: row.name, targetVersion: null };
  }

  if (kind === "flow") {
    const [flow] = await db
      .select({ id: standardFlows.id, name: standardFlows.name })
      .from(standardFlows)
      .where(eq(standardFlows.key, key))
      .limit(1);
    if (!flow) badInput(`standard flow "${key}" does not exist`);

    const [latest] = await db
      .select({ version: standardFlowVersions.version })
      .from(standardFlowVersions)
      .where(eq(standardFlowVersions.standardFlowId, flow.id))
      .orderBy(desc(standardFlowVersions.version))
      .limit(1);
    if (!latest) badInput(`standard flow "${key}" has no published version`);

    if (version != null) {
      const [selected] = await db
        .select({ version: standardFlowVersions.version })
        .from(standardFlowVersions)
        .where(
          and(
            eq(standardFlowVersions.standardFlowId, flow.id),
            eq(standardFlowVersions.version, version),
          ),
        )
        .limit(1);
      if (!selected)
        badInput(`standard flow "${key}" v${version} does not exist`);
    }

    return {
      targetName: flow.name,
      targetVersion: version ?? latest.version,
    };
  }

  const numeric = Number(key);
  if (!Number.isInteger(numeric)) {
    badInput("prompt targets must reference an existing prompt task id");
  }
  const [task] = await db
    .select({
      name: tasksTable.name,
      type: tasksTable.type,
      toolKey: tasksTable.toolKey,
    })
    .from(tasksTable)
    .where(and(eq(tasksTable.id, numeric), eq(tasksTable.isDraft, false)))
    .limit(1);
  if (!task || (task.type !== "textPrompt" && task.toolKey !== "prompt")) {
    badInput(`prompt task ${numeric} does not exist`);
  }
  return { targetName: task.name, targetVersion: null };
}

function normalizeFileIds(value: number[] | null | undefined): number[] {
  return [
    ...new Set((value ?? []).filter((id) => Number.isInteger(id) && id > 0)),
  ];
}

const MAX_TODO_OVERRIDES = 100;

function normalizeTodos(value: unknown): Record<string, unknown>[] {
  if (value == null) return [];
  if (!Array.isArray(value)) badInput("todos must be a list");

  return value.slice(0, MAX_TODO_OVERRIDES).flatMap((item) => {
    const record = asRecord(item);
    if (!record) return [];
    const name = typeof record.name === "string" ? record.name.trim() : "";
    if (!name) return [];
    const description =
      typeof record.description === "string" ? record.description.trim() : "";
    const doByDate =
      typeof record.doByDate === "string" && record.doByDate.trim()
        ? record.doByDate.trim()
        : null;
    return [
      {
        name,
        description,
        done: record.done === true,
        doByDate,
      },
    ];
  });
}

function computeAutoRunNextAt(input: {
  enabled: boolean;
  frequency: EvaluationAutoRunFrequency;
  hour: number;
  weekday: number;
  from?: Date;
}): Date | null {
  if (!input.enabled) return null;
  const from = input.from ?? new Date();
  const next = new Date(from.getTime());
  next.setSeconds(0, 0);

  if (input.frequency === "hourly") {
    next.setMinutes(0, 0, 0);
    next.setHours(next.getHours() + 1);
    return next;
  }

  next.setHours(input.hour, 0, 0, 0);
  if (input.frequency === "weekly") {
    while (next.getDay() !== input.weekday || next <= from) {
      next.setDate(next.getDate() + 1);
    }
  } else if (next <= from) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

function buildValues(
  userId: number,
  input: EvaluationInput,
  resolved: { targetName: string; targetVersion: number | null },
) {
  const autoRunEnabled = input.autoRunEnabled ?? false;
  const autoRunFrequency = parseAutoRunFrequency(input.autoRunFrequency);
  const autoRunHour = Math.min(23, Math.max(0, input.autoRunHour ?? 3));
  const autoRunWeekday = Math.min(6, Math.max(0, input.autoRunWeekday ?? 1));

  return {
    authorId: userId,
    name: requiredText(input.name, "name"),
    description: input.description?.trim() ?? "",
    targetKind: parseTargetKind(input.targetKind),
    targetKey: requiredText(input.targetKey, "targetKey"),
    targetName: input.targetName?.trim() || resolved.targetName,
    targetVersion: resolved.targetVersion,
    state: input.state ?? "",
    toolConfig: input.toolConfig ?? null,
    fileIds: normalizeFileIds(input.fileIds),
    todos: normalizeTodos(input.todos),
    expected: input.expected ?? {},
    generationModel: input.generationModel?.trim() ?? "",
    decisionModel: input.decisionModel?.trim() ?? "",
    judgeModel: input.judgeModel?.trim() ?? "",
    passThreshold: Math.min(1, Math.max(0, input.passThreshold ?? 0.5)),
    autoRunEnabled,
    autoRunFrequency,
    autoRunHour,
    autoRunWeekday,
    autoRunNextAt: computeAutoRunNextAt({
      enabled: autoRunEnabled,
      frequency: autoRunFrequency,
      hour: autoRunHour,
      weekday: autoRunWeekday,
    }),
  };
}

function assertOwned(row: EvaluationRow | undefined, userId: number) {
  if (!row || row.authorId !== userId) {
    badInput("evaluation not found");
  }
  return row;
}

export async function createEvaluation(
  userId: number,
  input: EvaluationInput,
): Promise<EvaluationRow> {
  const kind = parseTargetKind(input.targetKind);
  const key = requiredText(input.targetKey, "targetKey");
  const resolved = await resolveTarget(kind, key, input.targetVersion);
  const [row] = await db
    .insert(evaluations)
    .values(
      buildValues(
        userId,
        { ...input, targetKind: kind, targetKey: key },
        resolved,
      ),
    )
    .returning();
  if (!row) throw new Error("failed to create evaluation");
  return row;
}

export async function updateEvaluation(
  userId: number,
  id: number,
  input: EvaluationInput,
): Promise<EvaluationRow> {
  const [existingRow] = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.id, id))
    .limit(1);
  const existing = assertOwned(existingRow, userId);

  const kind = parseTargetKind(input.targetKind);
  const key = requiredText(input.targetKey, "targetKey");
  const resolved = await resolveTarget(kind, key, input.targetVersion);

  // A normal edit only resends the definition fields. Keep the existing
  // schedule instead of silently disabling an opt-in auto-run.
  const scheduleUnchanged =
    input.autoRunEnabled == null &&
    input.autoRunFrequency == null &&
    input.autoRunHour == null &&
    input.autoRunWeekday == null;
  const values = buildValues(
    userId,
    {
      ...input,
      targetKind: kind,
      targetKey: key,
      autoRunEnabled: input.autoRunEnabled ?? existing.autoRunEnabled,
      autoRunFrequency: input.autoRunFrequency ?? existing.autoRunFrequency,
      autoRunHour: input.autoRunHour ?? existing.autoRunHour,
      autoRunWeekday: input.autoRunWeekday ?? existing.autoRunWeekday,
      todos: input.todos ?? existing.todos,
    },
    resolved,
  );
  if (scheduleUnchanged) values.autoRunNextAt = existing.autoRunNextAt;

  const [row] = await db
    .update(evaluations)
    .set({ ...values, updatedAt: new Date() })
    .where(and(eq(evaluations.id, id), eq(evaluations.authorId, userId)))
    .returning();
  if (!row) badInput("evaluation not found");
  return row;
}

export async function deleteEvaluation(
  userId: number,
  id: number,
): Promise<boolean> {
  const [deleted] = await db
    .delete(evaluations)
    .where(and(eq(evaluations.id, id), eq(evaluations.authorId, userId)))
    .returning({ id: evaluations.id });
  return Boolean(deleted);
}

const MAX_ATTACHMENT_BYTES = 1_000_000;
const MAX_ATTACHMENTS_PER_EVALUATION = 20;

/** Text files owned by an evaluation, separate from the shared Files tree. */
export async function listEvaluationAttachments(
  evaluationId: number,
): Promise<EvaluationAttachmentRow[]> {
  return db
    .select()
    .from(evaluationAttachments)
    .where(eq(evaluationAttachments.evaluationId, evaluationId))
    .orderBy(evaluationAttachments.createdAt, evaluationAttachments.id);
}

/** Metadata for list/detail views; never loads file contents. */
export async function listEvaluationAttachmentSummaries(
  evaluationId: number,
): Promise<EvaluationAttachmentSummary[]> {
  return db
    .select({
      id: evaluationAttachments.id,
      evaluationId: evaluationAttachments.evaluationId,
      name: evaluationAttachments.name,
      contentType: evaluationAttachments.contentType,
      size: evaluationAttachments.size,
      createdAt: evaluationAttachments.createdAt,
    })
    .from(evaluationAttachments)
    .where(eq(evaluationAttachments.evaluationId, evaluationId))
    .orderBy(evaluationAttachments.createdAt, evaluationAttachments.id);
}

export async function createEvaluationAttachment(
  userId: number,
  evaluationId: number,
  input: { name: string; content: string; contentType?: string | null },
): Promise<EvaluationAttachmentRow> {
  const evaluation = await getEvaluation(userId, evaluationId);
  if (!evaluation) badInput("evaluation not found");

  const name = requiredText(input.name, "name");
  const content = input.content ?? "";
  const size = Buffer.byteLength(content, "utf8");
  if (size > MAX_ATTACHMENT_BYTES) {
    badInput(
      `"${name}" is ${size} bytes; evaluation files are limited to ${MAX_ATTACHMENT_BYTES}`,
    );
  }

  const [existing] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(evaluationAttachments)
    .where(eq(evaluationAttachments.evaluationId, evaluationId));
  if (Number(existing?.count ?? 0) >= MAX_ATTACHMENTS_PER_EVALUATION) {
    badInput(
      `an evaluation can hold at most ${MAX_ATTACHMENTS_PER_EVALUATION} files`,
    );
  }

  const contentType = input.contentType?.trim() || "text/plain";
  const [row] = await db
    .insert(evaluationAttachments)
    .values({ evaluationId, name, content, contentType, size })
    .returning();
  if (!row) throw new Error("failed to create evaluation attachment");
  return row;
}

export async function deleteEvaluationAttachment(
  userId: number,
  id: number,
): Promise<boolean> {
  const [row] = await db
    .select({ id: evaluationAttachments.id })
    .from(evaluationAttachments)
    .innerJoin(
      evaluations,
      eq(evaluationAttachments.evaluationId, evaluations.id),
    )
    .where(
      and(eq(evaluationAttachments.id, id), eq(evaluations.authorId, userId)),
    )
    .limit(1);
  if (!row) return false;

  const [deleted] = await db
    .delete(evaluationAttachments)
    .where(eq(evaluationAttachments.id, id))
    .returning({ id: evaluationAttachments.id });
  return Boolean(deleted);
}

export async function listEvaluations(
  userId: number,
): Promise<EvaluationRow[]> {
  return db
    .select()
    .from(evaluations)
    .where(eq(evaluations.authorId, userId))
    .orderBy(desc(evaluations.updatedAt), desc(evaluations.id));
}

export async function getEvaluation(
  userId: number,
  id: number,
): Promise<EvaluationRow | null> {
  const [row] = await db
    .select()
    .from(evaluations)
    .where(and(eq(evaluations.id, id), eq(evaluations.authorId, userId)))
    .limit(1);
  return row ?? null;
}

export async function setEvaluationAutoRun(
  userId: number,
  id: number,
  input: {
    enabled: boolean;
    frequency?: string | null;
    hour?: number | null;
    weekday?: number | null;
  },
): Promise<EvaluationRow> {
  const [existingRow] = await db
    .select()
    .from(evaluations)
    .where(eq(evaluations.id, id))
    .limit(1);
  const existing = assertOwned(existingRow, userId);

  const frequency = parseAutoRunFrequency(
    input.frequency ?? existing.autoRunFrequency,
  );
  const hour = Math.min(23, Math.max(0, input.hour ?? existing.autoRunHour));
  const weekday = Math.min(
    6,
    Math.max(0, input.weekday ?? existing.autoRunWeekday),
  );

  const [row] = await db
    .update(evaluations)
    .set({
      autoRunEnabled: input.enabled,
      autoRunFrequency: frequency,
      autoRunHour: hour,
      autoRunWeekday: weekday,
      autoRunNextAt: computeAutoRunNextAt({
        enabled: input.enabled,
        frequency,
        hour,
        weekday,
      }),
      updatedAt: new Date(),
    })
    .where(and(eq(evaluations.id, id), eq(evaluations.authorId, userId)))
    .returning();
  if (!row) badInput("evaluation not found");
  return row;
}

export async function listEvaluationTargets(): Promise<
  EvaluationTargetOption[]
> {
  const [decisionRows, catalogFlows, promptRows] = await Promise.all([
    db
      .select({
        id: decisionsTable.id,
        name: decisionsTable.name,
        instruction: decisionsTable.instruction,
        options: decisionsTable.options,
      })
      .from(decisionsTable)
      .orderBy(decisionsTable.name),
    getCatalogFlows(),
    db
      .select({
        id: tasksTable.id,
        name: tasksTable.name,
        type: tasksTable.type,
        toolKey: tasksTable.toolKey,
        toolConfig: tasksTable.toolConfig,
      })
      .from(tasksTable)
      .where(
        and(
          eq(tasksTable.isDraft, false),
          or(
            eq(tasksTable.type, "textPrompt"),
            eq(tasksTable.toolKey, "prompt"),
          ),
        ),
      )
      .orderBy(tasksTable.name),
  ]);

  const decisions: EvaluationTargetOption[] = decisionRows.map((row) => ({
    targetKind: "decision",
    key: String(row.id),
    name: row.name,
    description: row.instruction.slice(0, 240),
    targetVersion: null,
    options: row.options ?? [],
  }));

  const flows: EvaluationTargetOption[] = catalogFlows.map((item) => ({
    targetKind: "flow",
    key: item.flow.key,
    name: item.flow.name,
    description: item.flow.description,
    targetVersion: item.latest.version,
    options: null,
  }));

  const prompts: EvaluationTargetOption[] = promptRows.map((row) => {
    const config = asRecord(row.toolConfig);
    const prompt = typeof config?.prompt === "string" ? config.prompt : "";
    return {
      targetKind: "prompt",
      key: String(row.id),
      name: row.name,
      description: prompt.slice(0, 240),
      targetVersion: null,
      options: null,
    };
  });

  return [...prompts, ...decisions, ...flows];
}

export async function listEvaluationFiles(
  userId: number,
): Promise<EvaluationFileOption[]> {
  const rows = await listFileEntries({ viewerId: userId });
  return rows
    .filter(
      (row) =>
        row.kind === "file" &&
        row.fileType !== "image" &&
        row.fileType !== "audio" &&
        row.fileType !== "video" &&
        row.fileType !== "other",
    )
    .map((row) => ({
      id: row.id,
      name: row.name,
      path: row.relativePath,
      fileType: row.fileType,
    }));
}

export async function listEvaluationRuns(
  userId: number,
  evaluationId: number,
  limit = 20,
): Promise<EvalRunRow[]> {
  const evaluation = await getEvaluation(userId, evaluationId);
  if (!evaluation) badInput("evaluation not found");
  return db
    .select()
    .from(evalRuns)
    .where(eq(evalRuns.evaluationId, evaluationId))
    .orderBy(desc(evalRuns.startedAt), desc(evalRuns.id))
    .limit(limit);
}

export async function getRunById(runId: number): Promise<EvalRunRow | null> {
  const [row] = await db
    .select()
    .from(evalRuns)
    .where(eq(evalRuns.id, runId))
    .limit(1);
  return row ?? null;
}

export async function getEvaluationRun(
  userId: number,
  runId: number,
): Promise<EvalRunRow | null> {
  const [row] = await db
    .select({ run: evalRuns, authorId: evaluations.authorId })
    .from(evalRuns)
    .innerJoin(evaluations, eq(evalRuns.evaluationId, evaluations.id))
    .where(eq(evalRuns.id, runId))
    .limit(1);
  if (!row || row.authorId !== userId) return null;
  return row.run;
}

export async function listEvaluationRunCases(
  runId: number,
): Promise<EvalCaseResultRow[]> {
  return db
    .select()
    .from(evalCaseResults)
    .where(eq(evalCaseResults.runId, runId))
    .orderBy(evalCaseResults.id);
}

export async function getEvaluationStats(
  userId: number,
): Promise<EvaluationStats> {
  const rows = await db
    .select({ id: evaluations.id, autoRunEnabled: evaluations.autoRunEnabled })
    .from(evaluations)
    .where(eq(evaluations.authorId, userId));
  const ids = rows.map((row) => row.id);
  const totalEvaluations = rows.length;
  const scheduledEvaluations = rows.filter((row) => row.autoRunEnabled).length;

  if (ids.length === 0) {
    return {
      totalEvaluations,
      scheduledEvaluations,
      totalRuns: 0,
      completedRuns: 0,
      failedRuns: 0,
      passRate: 0,
      averageScore: 0,
      lastRunAt: null,
      recentRuns: [],
    };
  }

  const [aggregate] = await db
    .select({
      totalRuns: sql<number>`count(*)::int`,
      completedRuns: sql<number>`count(*) filter (where ${evalRuns.status} = 'completed')::int`,
      failedRuns: sql<number>`count(*) filter (where ${evalRuns.status} = 'failed')::int`,
      averageScore: sql<number>`coalesce(avg(case when ${evalRuns.summary} is not null then (${evalRuns.summary}->>'overallScore')::double precision end), 0)`,
      passRate: sql<number>`coalesce(avg(case when (${evalRuns.summary}->>'caseCount')::int > 0 then (${evalRuns.summary}->>'passedCount')::double precision / (${evalRuns.summary}->>'caseCount')::double precision end), 0)`,
      lastRunAt: sql<Date | null>`max(${evalRuns.finishedAt})`,
    })
    .from(evalRuns)
    .where(inArray(evalRuns.evaluationId, ids));

  const recentRuns = await db
    .select()
    .from(evalRuns)
    .where(inArray(evalRuns.evaluationId, ids))
    .orderBy(desc(evalRuns.startedAt), desc(evalRuns.id))
    .limit(10);

  return {
    totalEvaluations,
    scheduledEvaluations,
    totalRuns: Number(aggregate?.totalRuns ?? 0),
    completedRuns: Number(aggregate?.completedRuns ?? 0),
    failedRuns: Number(aggregate?.failedRuns ?? 0),
    passRate: Number(aggregate?.passRate ?? 0),
    averageScore: Number(aggregate?.averageScore ?? 0),
    lastRunAt: aggregate?.lastRunAt ? new Date(aggregate.lastRunAt) : null,
    recentRuns,
  };
}

/** Evaluations the scheduler may run right now. */
export async function listDueEvaluations(now: Date): Promise<EvaluationRow[]> {
  return db
    .select()
    .from(evaluations)
    .where(
      and(
        eq(evaluations.autoRunEnabled, true),
        lte(evaluations.autoRunNextAt, now),
      ),
    )
    .orderBy(evaluations.autoRunNextAt)
    .limit(5);
}

/**
 * Atomically claims a due evaluation by moving its next-run timestamp. The
 * conditional update keeps two backend processes from running the same
 * evaluation at the same time.
 */
export async function claimDueEvaluation(
  row: EvaluationRow,
  now: Date,
): Promise<boolean> {
  const next = computeAutoRunNextAt({
    enabled: true,
    frequency: row.autoRunFrequency,
    hour: row.autoRunHour,
    weekday: row.autoRunWeekday,
    from: now,
  });
  if (!next || !row.autoRunNextAt) return false;

  const claimed = await db
    .update(evaluations)
    .set({ autoRunNextAt: next, updatedAt: now })
    .where(
      and(
        eq(evaluations.id, row.id),
        eq(evaluations.autoRunEnabled, true),
        eq(evaluations.autoRunNextAt, row.autoRunNextAt),
      ),
    )
    .returning({ id: evaluations.id });

  return claimed.length > 0;
}

export { computeAutoRunNextAt };
