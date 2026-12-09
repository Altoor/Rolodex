import DecisionBuilder from "#components/decision/decisionBuilder";
import { DecisionPicker } from "#components/picker/decisionPicker";
import type { TaskType } from "@repo/queries/__generated__/graphql";

interface TaskDecisionSectionProps {
  type: TaskType;
  selectedDecisionId: number | undefined;
  onSelectDecision: (id: number | undefined) => void;
  /** Called after the selected decision's definition is saved. */
  onDecisionUpdated?: () => void;
}

const TaskDecisionSection = ({
  type,
  selectedDecisionId,
  onSelectDecision,
  onDecisionUpdated,
}: TaskDecisionSectionProps) => {
  if (type !== "decision") return null;

  return (
    <>
      <DecisionPicker
        label="Decision"
        selectedDecisionId={selectedDecisionId}
        onSelect={onSelectDecision}
        scope="task-decisions"
      />
      <DecisionBuilder
        selectedDecisionId={selectedDecisionId}
        onCreated={onSelectDecision}
        onUpdated={onDecisionUpdated}
      />
    </>
  );
};

export default TaskDecisionSection;
