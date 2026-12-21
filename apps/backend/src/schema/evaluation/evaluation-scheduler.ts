import { claimDueEvaluation, listDueEvaluations } from "./evaluation-service";
import { executeEvaluation } from "./evaluation-runner";

const TICK_MS = 60_000;

let timer: NodeJS.Timeout | undefined;
let ticking = false;

/**
 * Auto-run is opt-in per evaluation. The scheduler exists on every backend,
 * but it only ever picks rows whose `autoRunEnabled` flag is true, so a fresh
 * installation never starts a nightly model workload.
 */
export async function tickEvaluationScheduler(now = new Date()): Promise<void> {
  if (ticking) return;
  ticking = true;
  try {
    const due = await listDueEvaluations(now);
    for (const evaluation of due) {
      const claimed = await claimDueEvaluation(evaluation, now);
      if (!claimed) continue;
      try {
        await executeEvaluation(evaluation, "live");
      } catch (err) {
        console.error(
          `[evaluation] scheduled run ${evaluation.id} failed:`,
          err instanceof Error ? err.message : err,
        );
      }
    }
  } finally {
    ticking = false;
  }
}

export function startEvaluationScheduler(): void {
  if (timer) return;
  timer = setInterval(() => {
    void tickEvaluationScheduler().catch((err: unknown) => {
      console.error(
        "[evaluation] scheduler tick failed:",
        err instanceof Error ? err.message : err,
      );
    });
  }, TICK_MS);
  // Do not keep a short-lived CLI process alive just for the scheduler.
  timer.unref?.();
}

export function stopEvaluationScheduler(): void {
  if (!timer) return;
  clearInterval(timer);
  timer = undefined;
}
