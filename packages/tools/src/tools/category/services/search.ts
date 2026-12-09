import { and, eq, ilike } from "drizzle-orm";
import { categories, db } from "@repo/db";
import { getDecisionModelForUser } from "@repo/ai";
import { mergeToolInput, readNumber, readString } from "../../../utils";
import {
  ToolInputError,
  ToolNoMatchError,
  type ToolRunContext,
} from "../../../model";
import {
  DEFAULT_MINIMUM_CONFIDENCE,
  readMinimumThreshold,
} from "../../search-thresholds";
import {
  findCategoryById,
  listUserCategories,
  type CategoryRow,
} from "./category";
import { selectCategoryWithDecision } from "./selection";

export interface CategoryCandidate {
  id: number;
  name: string;
  ownerId: number;
  createdAt: string;
  updatedAt: string;
  score: number;
}

export interface CategoryMatches {
  /** Highest-scoring candidate. */
  category: CategoryCandidate;
  /** All candidates, in the order returned by the search strategy. */
  candidates: CategoryCandidate[];
}

function toCandidate(category: CategoryRow, score: number): CategoryCandidate {
  return {
    id: category.id,
    name: category.name,
    ownerId: category.ownerId,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
    score,
  };
}

/** Reads a category id embedded in `{ category: { id } }` tool state. */
function readEmbeddedCategoryId(value: unknown): number | undefined {
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    return readNumber(record, "id");
  }

  return undefined;
}

/**
 * Resolves category candidates with the same strategy used by the todo tools:
 * explicit id, lexical search, then the decision-model selector.
 */
export async function findCategoryMatches(
  context: ToolRunContext,
): Promise<CategoryMatches> {
  const input = mergeToolInput(context);
  const explicitId =
    readNumber(input, "id") ??
    readNumber(input, "categoryId") ??
    readEmbeddedCategoryId(input.category);

  if (explicitId !== undefined) {
    const category = await findCategoryById(context.userId, explicitId);
    if (!category) {
      throw new ToolInputError(`category ${explicitId} not found`);
    }

    return {
      category: toCandidate(category, 1),
      candidates: [],
    };
  }

  const queryText = readString(input, "query") ?? context.state;
  if (!queryText || !queryText.trim()) {
    throw new ToolInputError("category lookup requires a query or id");
  }

  const limit = Math.max(1, Math.floor(readNumber(input, "limit") ?? 5));
  const minimumConfidence = readMinimumThreshold(
    input,
    "minimumConfidence",
    DEFAULT_MINIMUM_CONFIDENCE,
  );

  const pattern = `%${queryText.trim()}%`;
  const rows = await db
    .select()
    .from(categories)
    .where(
      and(
        eq(categories.ownerId, context.userId),
        ilike(categories.name, pattern),
      ),
    )
    .limit(limit);

  if (rows.length > 0) {
    const candidates = rows.map((row) => toCandidate(row, 1));
    const best = candidates[0];
    if (!best) {
      throw new ToolNoMatchError("no matching category found");
    }
    return { category: best, candidates };
  }

  const model =
    readString(input, "decisionModel") ??
    readString(input, "model") ??
    context.decisionModel ??
    (await getDecisionModelForUser(context.userId));

  const userCategories = await listUserCategories(context.userId);
  if (userCategories.length === 0) {
    throw new ToolNoMatchError("no matching category found");
  }

  const selected = await selectCategoryWithDecision(
    userCategories,
    queryText,
    model,
    minimumConfidence,
  );

  return {
    category: toCandidate(selected, 1),
    candidates: [toCandidate(selected, 1)],
  };
}
