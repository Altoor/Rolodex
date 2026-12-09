import { TaskPicker } from "#components/picker/taskPicker";
import type { TaskOption } from "../taskCard.types";
import { NO_TASK } from "./switchTaskConfig";

interface SwitchTargetSelectProps {
  id: string;
  value: string;
  tasks: TaskOption[];
  noTargetLabel: string;
  label?: string;
  onChange: (value: string) => void;
}

export function SwitchTargetSelect({
  id,
  value,
  tasks,
  noTargetLabel,
  label = "Target task",
  onChange,
}: SwitchTargetSelectProps) {
  return (
    <TaskPicker
      label={label}
      triggerId={id}
      value={value}
      tasks={tasks}
      excludeInputs
      placeholder="Choose a task"
      noneOption={{
        value: NO_TASK,
        label: noTargetLabel,
        description: "No follow-up task is queued for this case.",
      }}
      onChange={onChange}
    />
  );
}
