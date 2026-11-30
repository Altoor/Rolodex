import { Plus } from "lucide-react";
import { Button } from "#components/ui/button";
import { TaskPicker } from "#components/picker/taskPicker";
import type { FlowTask } from "../taskFlowTypes";
import TaskTransfer from "./taskTransfer";

interface TaskFlowToolbarProps {
  tasks: FlowTask[];
  effectiveRootId: number | undefined;
  onRootChange: (taskId: number) => void;
  onCreateTask: () => void;
}

const TaskFlowToolbar = ({
  tasks,
  effectiveRootId,
  onRootChange,
  onCreateTask,
}: TaskFlowToolbarProps) => (
  <div className="flex flex-wrap items-center gap-2">
    <span className="text-sm text-muted-foreground">First task</span>
    <TaskPicker
      label="First task"
      value={effectiveRootId != null ? String(effectiveRootId) : undefined}
      tasks={tasks}
      triggerClassName="w-(--size-flow-root-select)"
      onChange={(value) => onRootChange(Number(value))}
      onCreateNew={onCreateTask}
    />
    <Button onClick={onCreateTask}>
      New Task <Plus />
    </Button>
    <div className="ml-auto">
      <TaskTransfer />
    </div>
  </div>
);

export default TaskFlowToolbar;
