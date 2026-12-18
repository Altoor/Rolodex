import { Field, FieldDescription, FieldLabel } from "#components/ui/field";
import { Input } from "#components/ui/input";
import { Textarea } from "#components/ui/textarea";
import { ModelSelectField } from "#components/settings/molecules/model-select-field";
import { NONE_MODEL } from "../evaluation-utils";

interface SubflowBuilderFieldsProps {
  modelNames: string[];
  description: string;
  exampleInput: string;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  passThreshold: string;
  onDescriptionChange: (value: string) => void;
  onExampleInputChange: (value: string) => void;
  onGenerationModelChange: (value: string) => void;
  onDecisionModelChange: (value: string) => void;
  onJudgeModelChange: (value: string) => void;
  onPassThresholdChange: (value: string) => void;
}

export function SubflowBuilderFields({
  modelNames,
  description,
  exampleInput,
  generationModel,
  decisionModel,
  judgeModel,
  passThreshold,
  onDescriptionChange,
  onExampleInputChange,
  onGenerationModelChange,
  onDecisionModelChange,
  onJudgeModelChange,
  onPassThresholdChange,
}: SubflowBuilderFieldsProps) {
  const modelOptions = modelNames.map((name) => ({ name }));

  return (
    <>
      <div className="grid gap-3 lg:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="subflow-description">
            What should this subflow do?
          </FieldLabel>
          <Textarea
            id="subflow-description"
            value={description}
            onChange={(event) => onDescriptionChange(event.target.value)}
            placeholder="e.g. Find the todo the user asks about, mark it done, and summarize what changed."
            rows={4}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="subflow-example">
            Example request (optional)
          </FieldLabel>
          <Textarea
            id="subflow-example"
            value={exampleInput}
            onChange={(event) => onExampleInputChange(event.target.value)}
            placeholder="Used as the test input. Leave blank to let the model invent one."
            rows={4}
          />
          <FieldDescription>
            The build is scored against this input. Nothing is saved until you
            press Save.
          </FieldDescription>
        </Field>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <ModelSelectField
          id="subflow-generation-model"
          label="Generation model"
          value={generationModel}
          noneValue={NONE_MODEL}
          noneLabel="Use default"
          placeholder="Default model"
          description="Authors the subflow."
          models={modelOptions}
          onChange={onGenerationModelChange}
        />
        <ModelSelectField
          id="subflow-decision-model"
          label="Decision model"
          value={decisionModel}
          noneValue={NONE_MODEL}
          noneLabel="Use default"
          placeholder="Default decision model"
          description="Chooses decision branches."
          models={modelOptions}
          onChange={onDecisionModelChange}
        />
        <ModelSelectField
          id="subflow-judge-model"
          label="Judge model"
          value={judgeModel}
          noneValue={NONE_MODEL}
          noneLabel="Use generation model"
          placeholder="Generation model"
          description="Scores the test run."
          models={modelOptions}
          onChange={onJudgeModelChange}
        />
        <Field>
          <FieldLabel htmlFor="subflow-threshold">Pass threshold</FieldLabel>
          <Input
            id="subflow-threshold"
            type="number"
            min="0"
            max="1"
            step="0.05"
            value={passThreshold}
            onChange={(event) => onPassThresholdChange(event.target.value)}
          />
          <FieldDescription>
            Every metric must reach this score.
          </FieldDescription>
        </Field>
      </div>
    </>
  );
}
