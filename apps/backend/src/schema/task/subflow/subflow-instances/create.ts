import { eq } from "drizzle-orm";
import { GraphQLError } from "graphql";
import { db, subflowInstances, tasks } from "@repo/db";
import { retargetInboundLinksToEntry } from "./boundaries";
import {
  definitionTaskIds,
  templateEntryTaskId,
  templateExitsWithSource,
} from "./definition";
import { loadTemplate } from "./template";
import type { InstanceRow, SubflowInstanceExit } from "./types";

/**
 * Places a template on the main flow. The instance only owns its boundary
 * rows; its tasks are the template's shared canonical rows, so editing the
 * template updates every instance.
 */
export async function createSubflowInstance(
  subflowId: number,
  input: { name?: string | null; positionX?: number; positionY?: number } = {},
): Promise<InstanceRow> {
  const template = await loadTemplate(subflowId);
  const entryTemplateTaskId = templateEntryTaskId(template.definition);
  if (entryTemplateTaskId == null) {
    throw new GraphQLError(
      "This subflow has no tasks yet, so it cannot be placed on the flow.",
      { extensions: { code: "BAD_USER_INPUT" } },
    );
  }
  const exits = templateExitsWithSource(template.definition);

  return db.transaction(async (tx) => {
    const [placeholder] = await tx
      .insert(subflowInstances)
      .values({
        subflowId,
        name: input.name?.trim() || template.name,
        positionX: input.positionX ?? 40,
        positionY: input.positionY ?? 40,
        entryTaskId: 0,
        entryTemplateTaskId,
        exits: [],
      })
      .returning();
    if (!placeholder) {
      throw new GraphQLError("Could not create the subflow instance.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }

    const [entryTask] = await tx
      .insert(tasks)
      .values({
        name: `${template.name} (enter)`,
        type: "tool",
        toolKey: null,
        subflowInstanceId: placeholder.id,
        subflowBoundaryRole: "entry",
        canRunInParallel: true,
      })
      .returning();
    if (!entryTask) {
      throw new GraphQLError("Could not create the subflow entry.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }

    await retargetInboundLinksToEntry(
      tx,
      definitionTaskIds(template.definition),
      entryTask.id,
    );

    const mappedExits: SubflowInstanceExit[] = [];
    for (const exit of exits) {
      const [exitTask] = await tx
        .insert(tasks)
        .values({
          name: `${template.name}: ${exit.name}`,
          type: "tool",
          toolKey: null,
          subflowInstanceId: placeholder.id,
          subflowBoundaryRole: "exit",
          subflowBoundaryExitId: exit.id,
          canRunInParallel: true,
        })
        .returning();
      if (!exitTask) {
        throw new GraphQLError("Could not create the subflow exit.", {
          extensions: { code: "INTERNAL_SERVER_ERROR" },
        });
      }
      mappedExits.push({
        id: exit.id,
        name: exit.name,
        sourceTaskId: exit.sourceTaskId,
        sourceHandle: exit.sourceHandle,
        exitTaskId: exitTask.id,
      });
    }

    const [instance] = await tx
      .update(subflowInstances)
      .set({
        entryTaskId: entryTask.id,
        exits: mappedExits,
        updatedAt: new Date(),
      })
      .where(eq(subflowInstances.id, placeholder.id))
      .returning();

    if (!instance) {
      throw new GraphQLError("Could not finish the subflow instance.", {
        extensions: { code: "INTERNAL_SERVER_ERROR" },
      });
    }
    return instance;
  });
}
