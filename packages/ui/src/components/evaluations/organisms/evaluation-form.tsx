import { Plus, X } from "lucide-react";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "#components/ui/accordion";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "#components/ui/card";
import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "#components/ui/field";
import { Input } from "#components/ui/input";
import { Spinner } from "#components/ui/spinner";
import { Textarea } from "#components/ui/textarea";
import { ErrorState } from "#components/feedback/error-state";
import { EvaluationBasicsFields } from "./evaluation-basics-fields";
import { EvaluationExpectedFields } from "./evaluation-expected-fields";
import { EvaluationFilesSection } from "./evaluation-files-section";
import { EvaluationModelFields } from "../molecules/evaluation-model-fields";
import { EvaluationTodosSection } from "./evaluation-todos-section";
import { commaList } from "../evaluation-utils";
import type {
  AttachmentDraft,
  EvaluationFileOption,
  EvaluationFormState,
  EvaluationTargetOption,
} from "../evaluation-types";

interface EvaluationFormProps {
  form: EvaluationFormState;
  targetsForKind: EvaluationTargetOption[];
  files: EvaluationFileOption[];
  modelNames: string[];
  selectedTargetOptions: string[] | null;
  saving: boolean;
  attachmentBusy: boolean;
  error: string | null;
  onChange: <K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) => void;
  onAddFiles: (files: File[]) => void;
  onRemoveAttachment: (attachment: AttachmentDraft) => void;
  onSubmit: () => void;
  onCancel: () => void;
}

export function EvaluationForm({
  form,
  targetsForKind,
  files,
  modelNames,
  selectedTargetOptions,
  saving,
  attachmentBusy,
  error,
  onChange,
  onAddFiles,
  onRemoveAttachment,
  onSubmit,
  onCancel,
}: EvaluationFormProps) {
  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <CardTitle>
          {form.id ? "Edit evaluation" : "Create evaluation"}
        </CardTitle>
        {form.id ? (
          <Button variant="ghost" size="sm" onClick={onCancel}>
            <X />
            Cancel edit
          </Button>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? <ErrorState title="Check the form" error={error} /> : null}
        <FieldGroup>
          <EvaluationBasicsFields
            form={form}
            targetsForKind={targetsForKind}
            onChange={onChange}
          />

          <Accordion>
            <EvaluationFilesSection
              form={form}
              files={files}
              attachmentBusy={attachmentBusy}
              onChange={onChange}
              onAddFiles={onAddFiles}
              onRemoveAttachment={onRemoveAttachment}
            />

            <AccordionItem value="tool-config">
              <AccordionTrigger>
                <span className="flex items-center gap-2">
                  Tool config override
                  <Badge variant="secondary">
                    {form.toolConfig.trim() ? "custom" : "none"}
                  </Badge>
                </span>
              </AccordionTrigger>
              <AccordionPanel className="flex flex-col gap-2 pb-3">
                <Textarea
                  id="evaluation-tool-config"
                  value={form.toolConfig}
                  onChange={(event) =>
                    onChange("toolConfig", event.target.value)
                  }
                  placeholder={'{"system": "Be concise."}'}
                  rows={3}
                  className="font-mono text-xs"
                />
                <FieldDescription>
                  Prompt targets merge this into the prompt tool config. Flow
                  targets merge it into the first task.
                </FieldDescription>
              </AccordionPanel>
            </AccordionItem>

            <EvaluationTodosSection form={form} onChange={onChange} />

            {form.targetKind === "flow" ? (
              <AccordionItem value="expected-tool-calls">
                <AccordionTrigger>
                  <span className="flex items-center gap-2">
                    Expected tool calls, in order
                    <Badge variant="secondary">
                      {commaList(form.expectedToolCalls).length}
                    </Badge>
                  </span>
                </AccordionTrigger>
                <AccordionPanel className="flex flex-col gap-2 pb-3">
                  <Textarea
                    id="expected-tool-calls"
                    value={form.expectedToolCalls}
                    onChange={(event) =>
                      onChange("expectedToolCalls", event.target.value)
                    }
                    placeholder="One per line, e.g. prompt"
                    rows={2}
                  />
                  <FieldDescription>
                    Leave empty if call order is not part of the check.
                  </FieldDescription>
                </AccordionPanel>
              </AccordionItem>
            ) : null}
          </Accordion>

          <EvaluationExpectedFields
            form={form}
            selectedTargetOptions={selectedTargetOptions}
            onChange={onChange}
          />

          <EvaluationModelFields
            form={form}
            modelNames={modelNames}
            onChange={onChange}
          />

          <Field>
            <FieldLabel htmlFor="pass-threshold">Pass threshold</FieldLabel>
            <Input
              id="pass-threshold"
              type="number"
              min={0}
              max={1}
              step={0.05}
              value={form.passThreshold}
              onChange={(event) =>
                onChange("passThreshold", event.target.value)
              }
            />
            <FieldDescription>
              A case passes when every applicable metric reaches this score.
            </FieldDescription>
          </Field>
        </FieldGroup>

        <div className="flex flex-wrap gap-2">
          <Button onClick={onSubmit} disabled={saving}>
            {saving ? <Spinner /> : <Plus />}
            {form.id ? "Save changes" : "Create evaluation"}
          </Button>
          {form.id ? (
            <Button variant="outline" onClick={onCancel}>
              Cancel
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}
