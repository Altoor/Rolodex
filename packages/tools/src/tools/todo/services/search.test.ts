import { describe, expect, it } from "vitest";
import { ToolInputError } from "../../../model";
import type { ToolRunContext } from "../../../model";
import { findTodoMatches } from "./search";

function context(overrides: Partial<ToolRunContext> = {}): ToolRunContext {
  return {
    userId: 1,
    runId: "run",
    taskId: 1,
    queuedTaskId: 1,
    state: "",
    toolState: [],
    outputType: "normal",
    config: {},
    model: null,
    decisionModel: null,
    ...overrides,
  };
}

async function capture(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => null,
    (error: unknown) => error,
  );
}

describe("findTodoMatches category filters", () => {
  it("ignores a null category left by an empty find_category", async () => {
    // find_category with allowEmpty appends `{ category: null, matched: false }`.
    // That means "no category", not "filter on nothing".
    const error = await capture(
      findTodoMatches(
        context({ toolState: [{ category: null, matched: false }] }),
      ),
    );

    expect(error).toBeInstanceOf(ToolInputError);
    expect((error as Error).message).toMatch(/requires a query or state/);
  });

  it("ignores an empty category list and a blank category name", async () => {
    const emptyList = await capture(
      findTodoMatches(context({ toolState: [{ categories: [] }] })),
    );
    const blankName = await capture(
      findTodoMatches(context({ toolState: [{ category: "   " }] })),
    );

    expect(emptyList).toBeInstanceOf(ToolInputError);
    expect(blankName).toBeInstanceOf(ToolInputError);
  });

  it("can ignore category filters when resolving a mutation target", async () => {
    // update_todo/mark_todo_done treat categories as values to write. A
    // category chosen by find_category must not filter the todo being updated.
    const error = await capture(
      findTodoMatches(
        context({
          toolState: [{ category: { id: 123, name: "Groceries" } }],
        }),
        { ignoreCategoryFilter: true },
      ),
    );

    expect(error).toBeInstanceOf(ToolInputError);
    expect((error as Error).message).toMatch(/requires a query or state/);
  });
});
