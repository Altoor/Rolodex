import { asNumber, asRecord } from "./types";

/**
 * Rewrites a `switch` toolConfig's task targets. Kept in its own module so
 * standard-flow materialization can reuse it without importing the full task
 * transfer parser (which would close a cycle through the task service).
 */
export function remapSwitchConfig(
  config: unknown,
  mapTaskId: (taskId: number) => number | null,
): unknown {
  const record = asRecord(config);
  if (!record) return config;

  let changed = false;
  const cases = Array.isArray(record.cases)
    ? record.cases.map((entry) => {
        const caseRecord = asRecord(entry);
        const nextTaskId = caseRecord ? asNumber(caseRecord.nextTaskId) : null;
        if (!caseRecord || nextTaskId == null) return entry;

        const mapped = mapTaskId(nextTaskId);
        if (mapped === nextTaskId) return entry;

        changed = true;
        return { ...caseRecord, nextTaskId: mapped };
      })
    : record.cases;

  const defaultTaskId = asNumber(record.defaultTaskId);
  const mappedDefault =
    defaultTaskId == null ? defaultTaskId : mapTaskId(defaultTaskId);
  if (defaultTaskId != null && mappedDefault !== defaultTaskId) {
    changed = true;
  }

  return changed
    ? {
        ...record,
        cases,
        defaultTaskId:
          defaultTaskId == null ? record.defaultTaskId : mappedDefault,
      }
    : config;
}
