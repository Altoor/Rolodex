import { todoBlock } from "./todo-block";
import { fileBlock } from "./file-block";
import { refinePromptBlock } from "./refine/refine-prompt-block";
import type { BlockDefinition } from "./types";

export const blocks: BlockDefinition[] = [
  fileBlock,
  todoBlock,
  refinePromptBlock,
];

export const blocksById = new Map(blocks.map((block) => [block.id, block]));
