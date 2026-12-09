import { db } from "@repo/db";
import { GraphQLError } from "graphql";
import {
  findCategoryByName,
  listUserCategories,
} from "@repo/tools/tools/category/services/category";
import { builder } from "../builder";
import { Todo, Category } from "./todo";
import { requireUserId } from "../auth";

/** Resolves category names to the caller's category ids, ignoring unknown ones. */
async function resolveCategoryIds(
  userId: number,
  names: string[],
): Promise<number[]> {
  const wanted = names.map((name) => name.trim()).filter(Boolean);
  if (wanted.length === 0) return [];

  const rows = await Promise.all(
    wanted.map((name) => findCategoryByName(userId, name)),
  );

  return [...new Set(rows.flatMap((row) => (row ? [row.id] : [])))];
}

builder.queryType({
  fields: (t) => ({
    getCategories: t.drizzleField({
      type: [Category],
      resolve: async (_query, _root, _args, ctx) => {
        const userId = requireUserId(ctx);
        return listUserCategories(userId);
      },
    }),

    getTodos: t.drizzleField({
      type: [Todo],
      args: {
        includeArchived: t.arg.boolean({ required: false }),
        category: t.arg.string({ required: false }),
        categories: t.arg.stringList({ required: false }),
      },
      resolve: async (
        _query,
        _root,
        { includeArchived, category, categories },
        ctx,
      ) => {
        const userId = requireUserId(ctx);
        const names = [...(category ? [category] : []), ...(categories ?? [])];
        const categoryIds = await resolveCategoryIds(userId, names);

        // Requested categories that do not resolve can never match a todo.
        if (names.some((name) => name.trim()) && categoryIds.length === 0) {
          return [];
        }

        return db.query.todos.findMany({
          where: {
            OR: [{ actorId: userId }, { authorId: userId }],
            ...(includeArchived ? {} : { archivedAt: { isNull: true } }),
            ...(categoryIds.length > 0
              ? { categories: { id: { in: categoryIds } } }
              : {}),
          },
          orderBy: (todos, { asc }) => [
            asc(todos.done),
            asc(todos.doByDate),
            asc(todos.id),
          ],
        });
      },
    }),

    getTodo: t.drizzleField({
      type: Todo,
      args: {
        id: t.arg.int({ required: true }),
      },
      resolve: async (_query, _root, { id }, ctx) => {
        const userId = requireUserId(ctx);
        const todo = await db.query.todos.findFirst({
          where: {
            AND: [
              {
                OR: [{ actorId: userId }, { authorId: userId }],
              },

              { id: id },
            ],
          },
        });
        if (!todo) {
          throw new GraphQLError("no todo found");
        }
        return todo;
      },
    }),
  }),
});
