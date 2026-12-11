import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ToolRunContext } from "../../model";

const dbMocks = vi.hoisted(() => {
  const state = {
    directory: [] as Array<{ id: number; name: string }>,
    userById: null as { id: number; name: string } | null,
    inserted: null as Record<string, unknown> | null,
  };

  const returning = vi.fn();
  const values = vi.fn((value: Record<string, unknown>) => {
    state.inserted = value;
    return { returning };
  });
  const insert = vi.fn(() => ({ values }));
  const orderBy = vi.fn(async () => state.directory);
  const limit = vi.fn(async () => (state.userById ? [state.userById] : []));
  const where = vi.fn(() => ({ limit }));
  const from = vi.fn(() => ({ orderBy, where }));
  const select = vi.fn(() => ({ from }));
  const transaction = vi.fn(async (fn: (tx: unknown) => unknown) =>
    fn({ insert, select }),
  );

  return {
    state,
    returning,
    values,
    insert,
    orderBy,
    limit,
    where,
    from,
    select,
    transaction,
  };
});

vi.mock("@repo/db", () => ({
  db: {
    select: dbMocks.select,
    insert: dbMocks.insert,
    transaction: dbMocks.transaction,
  },
  users: { id: { name: "id" }, name: { name: "name" } },
  todos: {},
  todoCategories: {},
}));

vi.mock("@repo/ai", () => ({
  todoEmbeddingText: () => "",
  tryEmbedText: async () => null,
}));

import { createTodoTool } from "./createTodo";

const alice = { id: 1, name: "Alice" };
const maria = { id: 2, name: "Maria" };

function context(
  config: Record<string, unknown> = {},
  toolState: Array<Record<string, unknown>> = [],
): ToolRunContext {
  return {
    userId: 1,
    runId: "run",
    taskId: 1,
    queuedTaskId: 1,
    state: "remind Maria to pick up the trash",
    toolState,
    outputType: "normal",
    config,
    model: null,
    decisionModel: null,
  };
}

describe("create_todo actor assignment", () => {
  beforeEach(() => {
    dbMocks.state.directory = [alice, maria];
    dbMocks.state.userById = alice;
    dbMocks.state.inserted = null;
    dbMocks.returning.mockReset();
    dbMocks.values.mockClear();
    dbMocks.insert.mockClear();
    dbMocks.orderBy.mockClear();
    dbMocks.limit.mockClear();
    dbMocks.where.mockClear();
    dbMocks.select.mockClear();

    dbMocks.returning.mockImplementation(async () => {
      const inserted = dbMocks.state.inserted ?? {};
      return [
        {
          id: 10,
          name: inserted.name,
          description: inserted.description,
          done: inserted.done,
          doByDate: inserted.doByDate ?? null,
          createdAt: new Date("2026-01-01T00:00:00Z"),
          archivedAt: null,
          authorId: inserted.authorId,
          actorId: inserted.actorId,
        },
      ];
    });
  });

  it("defaults the actor to the caller", async () => {
    const execution = await createTodoTool.execute(context({ name: "Task" }));

    expect(dbMocks.state.inserted).toMatchObject({
      authorId: 1,
      actorId: 1,
    });
    expect(execution.output).toMatchObject({
      todo: { actorId: 1, actorName: "Alice", authorId: 1 },
    });
  });

  it("assigns an explicit actor id while the caller stays the author", async () => {
    const execution = await createTodoTool.execute(
      context({ name: "Task", actorId: 2 }),
    );

    expect(dbMocks.state.inserted).toMatchObject({
      authorId: 1,
      actorId: 2,
    });
    expect(execution.output).toMatchObject({
      todo: { actorId: 2, actorName: "Maria", authorId: 1 },
    });
  });

  it("resolves an actor name case-insensitively after trimming", async () => {
    await createTodoTool.execute(
      context({ name: "Task", actorName: " maria " }),
    );

    expect(dbMocks.state.inserted).toMatchObject({
      authorId: 1,
      actorId: 2,
    });
  });

  it("fails clearly for an unknown actor name instead of self-assigning", async () => {
    await expect(
      createTodoTool.execute(context({ name: "Task", actorName: "Jo" })),
    ).rejects.toThrow('no user named "Jo"');
    expect(dbMocks.insert).not.toHaveBeenCalled();
  });

  it("fails clearly for an ambiguous actor name", async () => {
    dbMocks.state.directory = [
      { id: 2, name: "Alex" },
      { id: 3, name: "alex" },
    ];

    await expect(
      createTodoTool.execute(context({ name: "Task", actorName: "Alex" })),
    ).rejects.toThrow('multiple users are named "Alex" (ids 2, 3)');
    expect(dbMocks.insert).not.toHaveBeenCalled();
  });

  it("fails clearly for an unknown actor id", async () => {
    await expect(
      createTodoTool.execute(context({ name: "Task", actorId: 99 })),
    ).rejects.toThrow("user id 99 does not reference a user");
    expect(dbMocks.insert).not.toHaveBeenCalled();
  });

  it("rejects actorId and actorName together", async () => {
    await expect(
      createTodoTool.execute(
        context({ name: "Task", actorId: 2, actorName: "Maria" }),
      ),
    ).rejects.toThrow('"actorId" and "actorName" cannot be used together');
  });

  it("never lets an input spoof the author", async () => {
    await createTodoTool.execute(
      context({ name: "Task", authorId: 2, actorId: 2 }),
    );

    expect(dbMocks.state.inserted).toMatchObject({
      authorId: 1,
      actorId: 2,
    });
  });

  it("assigns Maria from earlier toolState for a remind flow", async () => {
    const execution = await createTodoTool.execute(
      context({}, [{ name: "Pick up the trash", actorName: "Maria" }]),
    );

    expect(dbMocks.state.inserted).toMatchObject({
      name: "Pick up the trash",
      authorId: 1,
      actorId: 2,
    });
    expect(execution.output).toMatchObject({
      todo: { name: "Pick up the trash", actorName: "Maria", actorId: 2 },
    });
  });
});
