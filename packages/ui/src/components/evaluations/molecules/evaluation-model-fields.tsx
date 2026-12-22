import { ModelSelectField } from "#components/settings/molecules/model-select-field";
import { NONE_MODEL } from "../evaluation-utils";
import type { EvaluationFormState } from "../evaluation-types";

interface EvaluationModelFieldsProps {
  form: EvaluationFormState;
  modelNames: string[];
  onChange: <K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) => void;
}

export function EvaluationModelFields({
  form,
  modelNames,
  onChange,
}: EvaluationModelFieldsProps) {
  const modelOptions = modelNames.map((name) => ({ name }));

  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <ModelSelectField
        id="generation-model"
        label="Generation model"
        value={form.generationModel || NONE_MODEL}
        noneValue={NONE_MODEL}
        noneLabel="Use the backend default"
        placeholder="Use the backend default"
        description="Runs the prompt or flow under test."
        models={modelOptions}
        onChange={(value) =>
          onChange("generationModel", value === NONE_MODEL ? "" : value)
        }
      />
      <ModelSelectField
        id="decision-model"
        label="Decision model"
        value={form.decisionModel || NONE_MODEL}
        noneValue={NONE_MODEL}
        noneLabel="Use the backend default"
        placeholder="Use the backend default"
        description="Chooses branches in flow evaluations."
        models={modelOptions}
        onChange={(value) =>
          onChange("decisionModel", value === NONE_MODEL ? "" : value)
        }
      />
      <ModelSelectField
        id="judge-model"
        label="Judge model"
        value={form.judgeModel || NONE_MODEL}
        noneValue={NONE_MODEL}
        noneLabel="Use the default judge"
        placeholder="Choose a dedicated judge"
        description="Grades live runs. A separate model is recommended."
        models={modelOptions}
        onChange={(value) =>
          onChange("judgeModel", value === NONE_MODEL ? "" : value)
        }
      />
    </div>
  );
}
