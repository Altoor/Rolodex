/** Collapses whitespace and trims, so formatting does not decide accuracy. */
export function normalizeText(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/** Common prefix/suffix-insensitive normalization used by exact-match metrics. */
export function normalizeAnswer(value: string): string {
  return normalizeText(
    value
      .toLowerCase()
      .replace(/^[\s"'`*_]+|[\s"'`*_.!?]+$/g, "")
      .replace(/[“”‘’]/g, '"'),
  );
}

export function clamp01(value: number): number {
  if (Number.isNaN(value) || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/** Longest common subsequence length for two ordered string lists. */
export function longestCommonSubsequenceLength(
  expected: readonly string[],
  actual: readonly string[],
): number {
  const rows = expected.length + 1;
  const cols = actual.length + 1;
  const table = Array.from({ length: rows }, () =>
    new Array<number>(cols).fill(0),
  );

  for (let i = 1; i < rows; i += 1) {
    for (let j = 1; j < cols; j += 1) {
      if (expected[i - 1] === actual[j - 1]) {
        table[i]![j] = table[i - 1]![j - 1]! + 1;
      } else {
        table[i]![j] = Math.max(table[i - 1]![j]!, table[i]![j - 1]!);
      }
    }
  }

  return table[expected.length]![actual.length]!;
}

/** Multiset overlap count, used for precision/recall on tool calls. */
export function overlapCount(
  expected: readonly string[],
  actual: readonly string[],
): number {
  const counts = new Map<string, number>();
  for (const key of actual) counts.set(key, (counts.get(key) ?? 0) + 1);

  let matched = 0;
  for (const key of expected) {
    const remaining = counts.get(key) ?? 0;
    if (remaining > 0) {
      matched += 1;
      counts.set(key, remaining - 1);
    }
  }
  return matched;
}
