import { randomUUID } from "node:crypto";
import type {
  AttemptRecord,
  BuildState,
  SubflowBuildResult,
} from "./subflow-builder";

export type SubflowBuildStatus =
  | "running"
  | "awaiting_continuation"
  | "completed"
  | "failed";

export type SubflowBuildEventKind =
  | "started"
  | "continued"
  | "attempt_started"
  | "thinking"
  | "generated"
  | "validation_failed"
  | "validation_passed"
  | "definition_review"
  | "judge_error"
  | "scored"
  | "retry"
  | "awaiting_continuation"
  | "completed"
  | "failed";

export interface SubflowBuildEvent {
  jobId: string;
  sequence: number;
  kind: SubflowBuildEventKind;
  message: string;
  attempt: number | null;
  maxAttempts: number;
  thinking: string | null;
  detail: unknown;
  result: SubflowBuildResult | null;
  createdAt: Date;
}

export interface SubflowBuildJob {
  id: string;
  userId: number;
  status: SubflowBuildStatus;
  state: BuildState;
  history: AttemptRecord[];
  attemptsUsed: number;
  maxAttempts: number;
  result: SubflowBuildResult | null;
  error: string | null;
  events: SubflowBuildEvent[];
  createdAt: Date;
  updatedAt: Date;
}

interface InternalJob extends SubflowBuildJob {
  listeners: Set<() => void>;
}

const jobs = new Map<string, InternalJob>();

const TERMINAL: ReadonlySet<SubflowBuildStatus> = new Set([
  "completed",
  "failed",
]);

/** Maximum number of attempts a single build may accumulate across resumes. */
export const MAX_BUILD_ATTEMPTS = 50;

/** How long an idle job stays available for a reconnect. */
const JOB_TTL_MS = 2 * 60 * 60 * 1000;

function isTerminal(status: SubflowBuildStatus): boolean {
  return TERMINAL.has(status);
}

function notify(job: InternalJob): void {
  for (const listener of job.listeners) listener();
  job.listeners.clear();
}

function pruneJobs(now = Date.now()): void {
  for (const [id, job] of jobs) {
    const idle = now - job.updatedAt.getTime() > JOB_TTL_MS;
    if (!idle) continue;
    if (job.status === "running") continue;
    // A live subscription may still be waiting to continue this job.
    if (job.listeners.size > 0) continue;
    jobs.delete(id);
  }
}

export function createBuildJob(
  userId: number,
  state: BuildState,
  maxAttempts: number,
): SubflowBuildJob {
  pruneJobs();
  const now = new Date();
  const job: InternalJob = {
    id: randomUUID(),
    userId,
    status: "running",
    state,
    history: [],
    attemptsUsed: 0,
    maxAttempts,
    result: null,
    error: null,
    events: [],
    createdAt: now,
    updatedAt: now,
    listeners: new Set(),
  };
  jobs.set(job.id, job);
  return job as SubflowBuildJob;
}

export function getBuildJob(jobId: string): SubflowBuildJob | undefined {
  return jobs.get(jobId);
}

export function getOwnedBuildJob(
  jobId: string,
  userId: number,
): SubflowBuildJob | undefined {
  const job = jobs.get(jobId);
  return job && job.userId === userId ? job : undefined;
}

function internal(job: SubflowBuildJob): InternalJob {
  const stored = jobs.get(job.id);
  if (!stored) throw new Error("build job is no longer available");
  return stored;
}

export function appendBuildEvent(
  job: SubflowBuildJob,
  input: {
    kind: SubflowBuildEventKind;
    message: string;
    attempt?: number | null;
    thinking?: string | null;
    detail?: unknown;
    result?: SubflowBuildResult | null;
  },
): SubflowBuildEvent {
  const stored = internal(job);
  const event: SubflowBuildEvent = {
    jobId: stored.id,
    sequence: stored.events.length + 1,
    kind: input.kind,
    message: input.message,
    attempt: input.attempt ?? null,
    maxAttempts: stored.maxAttempts,
    thinking: input.thinking ?? null,
    detail: input.detail ?? null,
    result: input.result ?? null,
    createdAt: new Date(),
  };
  stored.events.push(event);
  stored.updatedAt = event.createdAt;
  notify(stored);
  return event;
}

export function setBuildStatus(
  job: SubflowBuildJob,
  status: SubflowBuildStatus,
  result?: SubflowBuildResult | null,
): void {
  const stored = internal(job);
  stored.status = status;
  stored.updatedAt = new Date();
  if (result !== undefined) stored.result = result;
  notify(stored);
}

export function reopenBuildJob(
  job: SubflowBuildJob,
  maxAttempts: number,
): void {
  const stored = internal(job);
  stored.status = "running";
  stored.maxAttempts = Math.min(MAX_BUILD_ATTEMPTS, maxAttempts);
  stored.updatedAt = new Date();
  notify(stored);
}

function waitForEvents(job: SubflowBuildJob, index: number): Promise<void> {
  const stored = internal(job);
  return new Promise((resolve) => {
    if (stored.events.length > index || isTerminal(stored.status)) {
      resolve();
      return;
    }
    stored.listeners.add(resolve);
  });
}

/**
 * Replays buffered events, then waits for new ones. The stream stays open
 * while a job is awaiting continuation so pressing "Continue trying" resumes
 * the same subscription without losing the trace.
 */
export async function* subscribeToBuildEvents(
  jobId: string,
  userId: number,
): AsyncGenerator<SubflowBuildEvent> {
  const job = getOwnedBuildJob(jobId, userId);
  if (!job) throw new Error("build not found");
  const stored = internal(job);

  let index = 0;
  for (;;) {
    while (index < stored.events.length) {
      yield stored.events[index++]!;
    }
    if (isTerminal(stored.status)) {
      if (index < stored.events.length) continue;
      return;
    }
    await waitForEvents(stored, index);
  }
}
