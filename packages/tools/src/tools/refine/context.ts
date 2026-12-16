import { serializeToolState } from "../../utils";
import type { ToolStateEntry } from "../../model";

export interface RefineContext {
  /** Readable serialization handed to the model. */
  text: string;
  entries: number;
  truncated: boolean;
}

/**
 * Serializes the accumulated toolState for the refiner. The budget keeps a
 * large find result from crowding out the user's state, and the marker makes
 * truncation visible to the model instead of silently dropping context.
 */
export function buildRefineContext(
  toolState: ToolStateEntry[],
  maxChars: number,
): RefineContext {
  if (toolState.length === 0) {
    return { text: "(no tool state)", entries: 0, truncated: false };
  }

  const serialized = serializeToolState(toolState, "json");
  if (serialized.length <= maxChars) {
    return { text: serialized, entries: toolState.length, truncated: false };
  }

  const head = serialized.slice(0, Math.max(0, maxChars));
  return {
    text: `${head}\n\n… context truncated at ${maxChars} characters; ${toolState.length} tool-state entries total.`,
    entries: toolState.length,
    truncated: true,
  };
}
