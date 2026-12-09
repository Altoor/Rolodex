import { readNumber } from "../../../utils";
import { ToolInputError } from "../../../model";
import {
  findCategoryById,
  findOrCreateCategory,
  type CategoryRow,
} from "./category";

interface CategoryRequest {
  id?: number;
  name?: string;
}

/** Reads a single category reference: an id, a name, or a find_category result. */
function readCategoryRequest(value: unknown): CategoryRequest | null {
  if (value === undefined || value === null) return null;

  if (typeof value === "string") {
    const name = value.trim();
    return name ? { name } : null;
  }

  if (typeof value === "object" && !Array.isArray(value)) {
    const record = value as Record<string, unknown>;
    const id = readNumber(record, "id");

    if (id !== undefined) return { id };

    if (record.name === undefined || record.name === null) return null;
    if (typeof record.name !== "string") {
      throw new ToolInputError('"category.name" must be a string');
    }

    const name = record.name.trim();
    return name ? { name } : null;
  }

  throw new ToolInputError(
    '"category" must be a name or a category from find_category',
  );
}

async function resolveRequests(
  userId: number,
  requests: CategoryRequest[],
): Promise<CategoryRow[]> {
  const rows = await Promise.all(
    requests.map(async (request) => {
      if (request.id !== undefined) {
        const category = await findCategoryById(userId, request.id);
        if (!category) {
          throw new ToolInputError(`category ${request.id} not found`);
        }
        return category;
      }

      if (request.name !== undefined) {
        return findOrCreateCategory(userId, request.name);
      }

      return null;
    }),
  );

  const byId = new Map<number, CategoryRow>();
  for (const row of rows) {
    if (row) byId.set(row.id, row);
  }

  return [...byId.values()];
}

function readCategoryList(value: unknown): CategoryRequest[] {
  const items = Array.isArray(value) ? value : [value];
  const requests: CategoryRequest[] = [];

  for (const item of items) {
    const request = readCategoryRequest(item);
    if (request) requests.push(request);
  }

  return requests;
}

/**
 * Resolves the categories supplied to create_todo/update_todo.
 *
 * - `undefined` means the field was not supplied (update keeps the current set).
 * - An empty list means the todo's categories were cleared.
 * - Names resolve to the user's existing categories or create new ones.
 * - Ids (or find_category results) must belong to the user.
 */
export async function resolveCategoriesInput(
  userId: number,
  input: Record<string, unknown>,
): Promise<CategoryRow[] | undefined> {
  if (input.categories !== undefined) {
    return resolveRequests(userId, readCategoryList(input.categories));
  }

  const explicitId = readNumber(input, "categoryId");
  const category = input.category;

  if (explicitId === undefined && category === undefined) return undefined;

  if (explicitId !== undefined) {
    const row = await findCategoryById(userId, explicitId);
    if (!row) {
      throw new ToolInputError(`category ${explicitId} not found`);
    }
    return [row];
  }

  const request = readCategoryRequest(category);
  if (!request) return [];

  return resolveRequests(userId, [request]);
}

/** Single-category compatibility wrapper for callers that only accept one. */
export async function resolveCategoryInput(
  userId: number,
  input: Record<string, unknown>,
): Promise<CategoryRow | null | undefined> {
  const categories = await resolveCategoriesInput(userId, input);
  if (categories === undefined) return undefined;
  return categories[0] ?? null;
}
