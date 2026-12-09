import DecisionBuilder from "#components/decision/decisionBuilder";
import { DecisionPicker } from "#components/picker/decisionPicker";
import type { TaskType } from "@repo/queries/__generated__/graphql";

interface TaskDecisionSectionProps {
  type: TaskType;
  selectedDecisionId: number | undefined;
  onSelectDecision: (id: number | undefined) => void;
}

const TaskDecisionSection = ({
  type,
  selectedDecisionId,
  onSelectDecision,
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
      />
    </>
  );
};

export default TaskDecisionSection;
