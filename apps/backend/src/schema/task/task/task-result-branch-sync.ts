/**
 * Pure logic for computing which decision options need new result branches.
 *
 * This file has no database dependencies so it can be unit-tested in
 * isolation.
 */

/**
 * Determine which options from a decision are missing result branches on a task.
 *
 * @param decisionOptions  options defined on the decision
 * @param existingOptions  option values already present as taskResults
 * @returns option values that would need new branches, preserving order
 */
export function computeNewOptions(
  decisionOptions: Array<string | null>,
  existingOptions: Array<string | null>,
): string[] {
  const existingSet = new Set(existingOptions.filter((o): o is string => o != null));
  return decisionOptions.filter(
    (opt): opt is string => opt != null && !existingSet.has(opt),
  );
}
