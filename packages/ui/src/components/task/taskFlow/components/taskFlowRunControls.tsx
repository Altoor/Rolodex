import type { ComponentProps } from "react";
import TaskFlowToolbar from "./taskFlowToolbar";

type TaskFlowRunControlsProps = ComponentProps<typeof TaskFlowToolbar>;

/**
 * Card wrapper for the run controls, kept apart from the canvas so they stay
 * reachable while the graph is panned or zoomed.
 */
const TaskFlowRunControls = (props: TaskFlowRunControlsProps) => (
  <div className="flex flex-col gap-2 rounded-lg border bg-card p-3">
    <div className="flex flex-col gap-0.5">
      <p className="text-sm font-medium">Run controls</p>
      <p className="text-xs text-muted-foreground">
        Pick where runs start, create or organize subflows, or move this flow
        between instances.
      </p>
    </div>
    <TaskFlowToolbar {...props} />
  </div>
);

export default TaskFlowRunControls;
