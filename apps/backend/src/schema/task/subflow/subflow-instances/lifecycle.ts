import { eq, inArray } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, subflowInstances, tasks } from "@repo/db";
import { boundaryIds, clearBoundaryReferences } from "./boundaries";
import type { Executor, InstanceRow } from "./types";

/** Re-positions or renames a placement without touching the template. */
export async function updateSubflowInstance(
  id: number,
  input: { name?: string | null; positionX?: number; positionY?: number },
): Promise<InstanceRow> {
  const [updated] = await db
    .update(subflowInstances)
    .set({
      ...(input.name != null && input.name.trim().length > 0
        ? { name: input.name.trim() }
        : {}),
      ...(input.positionX != null ? { positionX: input.positionX } : {}),
      ...(input.positionY != null ? { positionY: input.positionY } : {}),
      updatedAt: new Date(),
    })
    .where(eq(subflowInstances.id, id))
    .returning();
  if (!updated) {
    throw new GraphQLError("Subflow instance not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }
  return updated;
}

/** Deletes one placement's boundary rows and record within an executor. */
async function deleteSubflowInstanceWith(
  executor: Executor,
  id: number,
): Promise<string> {
  const [instance] = await executor
    .select()
    .from(subflowInstances)
    .where(eq(subflowInstances.id, id))
    .limit(1);
  if (!instance) {
    throw new GraphQLError("Subflow instance not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  const ids = boundaryIds(instance);
  await clearBoundaryReferences(executor, ids);
  if (ids.length > 0) {
    await executor.delete(tasks).where(inArray(tasks.id, ids));
  }
  await executor.delete(subflowInstances).where(eq(subflowInstances.id, id));

  return "successfully removed subflow instance";
}

/** Removes one placement; the shared template tasks are left untouched. */
export async function deleteSubflowInstance(id: number): Promise<string> {
  return db.transaction((tx) => deleteSubflowInstanceWith(tx, id));
}

/** Deletes every placement of a template (used when the template is deleted). */
export async function deleteInstancesForTemplate(
  subflowId: number,
  executor: Executor = db,
): Promise<void> {
  const rows = await executor
    .select()
    .from(subflowInstances)
    .where(eq(subflowInstances.subflowId, subflowId));
  for (const row of rows) {
    await deleteSubflowInstanceWith(executor, row.id);
  }
}

export async function getSubflowInstances(): Promise<InstanceRow[]> {
  return db
    .select()
    .from(subflowInstances)
    .orderBy(subflowInstances.createdAt, subflowInstances.id);
}
