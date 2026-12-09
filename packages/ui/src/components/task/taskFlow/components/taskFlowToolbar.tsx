import { GitFork, Pencil, Plus, Ungroup } from "lucide-react";
import { Button } from "#components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "#components/ui/select";
import { TaskPicker } from "#components/picker/taskPicker";
import type { FlowTask } from "../taskFlowTypes";
import TaskTransfer from "./taskTransfer";
import { SubflowTransfer } from "./subflowTransfer";

const MAIN_FLOW_VALUE = "__main__";

interface SubflowOption {
  id: number;
  name: string;
}

interface TaskFlowToolbarProps {
  tasks: FlowTask[];
  effectiveRootId: number | undefined;
  onRootChange: (taskId: number) => void;
  /** Omit to hide the create button (for example inside a subflow). */
  onCreateTask?: () => void;
  subflows: SubflowOption[];
  activeSubflowId: number | null;
  activeSubflowName?: string;
  onSubflowChange: (subflowId: number | null) => void;
  onRenameSubflow?: () => void;
  onDissolveSubflow?: () => void;
  /** Present only while editing a standard template. */
  onForkSubflow?: () => void;
  onSubflowImported?: (subflowId: number) => void;
}

const TaskFlowToolbar = ({
  tasks,
  effectiveRootId,
  onRootChange,
  onCreateTask,
  subflows,
  activeSubflowId,
  activeSubflowName,
  onSubflowChange,
  onRenameSubflow,
  onDissolveSubflow,
  onForkSubflow,
  onSubflowImported,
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

    <span className="text-sm text-muted-foreground">Subflow</span>
    <Select
      value={
        activeSubflowId != null ? String(activeSubflowId) : MAIN_FLOW_VALUE
      }
      onValueChange={(value) =>
        onSubflowChange(value === MAIN_FLOW_VALUE ? null : Number(value))
      }
    >
      <SelectTrigger className="w-(--size-flow-root-select)">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value={MAIN_FLOW_VALUE}>Main flow</SelectItem>
          {subflows.map((subflow) => (
            <SelectItem key={subflow.id} value={String(subflow.id)}>
              {subflow.name}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>

    {onCreateTask ? (
      <Button onClick={onCreateTask}>
        New Task <Plus />
      </Button>
    ) : null}

    {activeSubflowId != null && onRenameSubflow ? (
      <Button
        variant="outline"
        onClick={onRenameSubflow}
        title={
          activeSubflowName
            ? `Rename ${activeSubflowName}`
            : "Rename subflow"
        }
      >
        Rename <Pencil />
      </Button>
    ) : null}

    {activeSubflowId != null && onForkSubflow ? (
      <Button
        variant="outline"
        onClick={onForkSubflow}
        title="Create an independent copy of this standard that no longer updates with it"
      >
        Create new subflow <GitFork />
      </Button>
    ) : null}

    {activeSubflowId != null && onDissolveSubflow ? (
      <Button variant="outline" onClick={onDissolveSubflow}>
        Dissolve <Ungroup />
      </Button>
    ) : null}

    <div className="ml-auto flex flex-wrap items-center gap-2">
      <SubflowTransfer
        activeSubflowId={activeSubflowId}
        onImported={onSubflowImported}
      />
      <TaskTransfer />
    </div>
  </div>
);

export default TaskFlowToolbar;
