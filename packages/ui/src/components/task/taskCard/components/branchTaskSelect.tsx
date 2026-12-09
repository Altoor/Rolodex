import { Field, FieldLabel } from "#components/ui/field";
import { SelectController } from "#components/ui/select";
import { TaskPicker } from "#components/picker/taskPicker";
import { useFormContext } from "react-hook-form";
import { NO_BRANCH_TASK, type TaskFormValues } from "../../task-form";
import type { TaskOption } from "../taskCard.types";

type BranchFieldName = "onTrueTaskId" | "onFalseTaskId" | "joinTaskId";

interface BranchTaskSelectProps {
  name: BranchFieldName;
  label: string;
  tasks: TaskOption[];
  noneLabel?: string;
}

const BranchTaskSelect = ({
  name,
  label,
  tasks,
  noneLabel,
}: BranchTaskSelectProps) => {
  const { control } = useFormContext<TaskFormValues>();

  return (
    <Field>
      <FieldLabel>{label}</FieldLabel>
      <SelectController
        name={name}
        control={control}
        defaultValue={NO_BRANCH_TASK}
      >
        {(value, onChange) => (
          <TaskPicker
            label={label}
            value={value ?? NO_BRANCH_TASK}
            tasks={tasks}
            excludeInputs
            noneOption={{
              value: NO_BRANCH_TASK,
              label: noneLabel ?? "Stop run",
              description: "End the run when this branch is taken.",
            }}
            onChange={(next) => onChange(next)}
          />
        )}
      </SelectController>
    </Field>
  );
};

export default BranchTaskSelect;
