/**
 * Resolves which task a run should start from.
 *
 * Explicit request wins, then the user's saved default, then the installation
 * default. Users can override the installation default on their account page.
 */
export function resolveStartingTaskId(
  inputTaskId: number | null | undefined,
  userDefaultTaskId: number | null | undefined,
  appDefaultTaskId: number | null | undefined,
): number | null {
  return inputTaskId ?? userDefaultTaskId ?? appDefaultTaskId ?? null;
}
