import type { FieldArrayWithId } from "react-hook-form";
import { CardTitle } from "#components/ui/card";
import TaskResultOption from "../../taskResultOption/taskResultOption";
import type { TaskFormValues } from "../../task-form";

interface TaskResultsSectionProps {
  resultFields: FieldArrayWithId<TaskFormValues, "taskResults", "id">[];
  options: string[];
  canEditResults: boolean;
}

const TaskResultsSection = ({
  resultFields,
  options,
  canEditResults,
}: TaskResultsSectionProps) => (
  <div className="flex flex-col gap-3">
    <CardTitle>Results</CardTitle>
    {!canEditResults ? (
      <p className="text-sm text-muted-foreground">
        Save the task before editing result thresholds.
      </p>
    ) : resultFields.length === 0 ? (
      <p className="text-sm text-muted-foreground">
        Results are created automatically from the selected decision.
      </p>
    ) : (
      <div className="flex flex-row flex-wrap gap-2">
        {resultFields.map((field, index) => (
          <TaskResultOption key={field.id} index={index} options={options} />
        ))}
      </div>
    )}
  </div>
);

export default TaskResultsSection;
