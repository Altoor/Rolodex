import { Plus } from "lucide-react";
import { Button } from "#components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import type { FlowTask } from "../taskFlowTypes";
import TaskTransfer from "./taskTransfer";

interface TaskFlowRunControlsProps {
  tasks: FlowTask[];
  effectiveRootId: number | undefined;
  onRootChange: (taskId: number) => void;
  onCreateTask: () => void;
}

/**
 * Controls that affect a run as a whole, kept apart from the canvas so they
 * stay reachable while the graph is panned or zoomed.
 */
const TaskFlowRunControls = ({
  tasks,
  effectiveRootId,
  onRootChange,
  onCreateTask,
}: TaskFlowRunControlsProps) => (
  <div className="flex flex-col gap-2 rounded-lg border bg-card p-3">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div className="flex flex-col gap-0.5">
        <p className="text-sm font-medium">Run controls</p>
        <p className="text-xs text-muted-foreground">
          Pick where runs start, create a task, or move this flow between
          instances.
        </p>
      </div>
      <TaskTransfer />
    </div>

    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">First task</span>
      <Select
        value={effectiveRootId != null ? String(effectiveRootId) : ""}
        onValueChange={(value) => onRootChange(Number(value))}
      >
        <SelectTrigger className="w-(--size-flow-root-select)">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {tasks.map((task) => (
              <SelectItem key={task.id} value={String(task.id)}>
                {task.name ?? "Untitled task"}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <Button onClick={onCreateTask}>
        New Task <Plus />
      </Button>
    </div>
  </div>
);

export default TaskFlowRunControls;
