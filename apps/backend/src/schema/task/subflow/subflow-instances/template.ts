import { eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, subflows } from "@repo/db";
import type { SubflowRow } from "./types";

/** Loads a template or throws the GraphQL not-found error used across the API. */
export async function loadTemplate(id: number): Promise<SubflowRow> {
  const [row] = await db
    .select()
    .from(subflows)
    .where(eq(subflows.id, id))
    .limit(1);
  if (!row) {
    throw new GraphQLError("Subflow not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }
  return row;
}
