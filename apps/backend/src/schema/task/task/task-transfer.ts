import { builder } from "../../builder";
import { requireUserId } from "../../auth";
import { exportTasksFile, importTasksFile } from "./task-transfer-service";

builder.queryType({
  fields: (t) => ({
    exportTasks: t.field({
      type: "JSON",
      args: {
        taskIds: t.arg.intList({ required: false }),
      },
      resolve: async (_root, { taskIds }, ctx) => {
        const userId = requireUserId(ctx);
        return exportTasksFile(userId, taskIds ?? undefined);
      },
    }),
  }),
});

builder.mutationType({
  fields: (t) => ({
    importTasks: t.field({
      type: "JSON",
      args: {
        data: t.arg({ type: "JSON", required: true }),
        reuseExisting: t.arg.boolean({ required: false }),
        subflowId: t.arg.int({ required: false }),
      },
      resolve: async (_root, { data, reuseExisting, subflowId }, ctx) => {
        const userId = requireUserId(ctx);
        return importTasksFile(userId, data, {
          reuseExisting: reuseExisting ?? false,
          subflowId: subflowId ?? null,
        });
      },
    }),
  }),
});
