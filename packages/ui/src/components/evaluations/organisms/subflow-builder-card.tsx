import { Play, Plus, RefreshCw } from "lucide-react";
import { ErrorState } from "#components/feedback/error-state";
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "#components/ui/accordion";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "#components/ui/card";
import { Spinner } from "#components/ui/spinner";
import { SubflowAttemptRow } from "../molecules/subflow-attempt-row";
import { SubflowBuildResult } from "../molecules/subflow-build-result";
import { SubflowBuilderFields } from "./subflow-builder-fields";
import type {
  SubflowAttemptView,
  SubflowBuildView,
} from "../subflow-build-model";

interface SubflowBuilderCardProps {
  modelNames: string[];
  description: string;
  exampleInput: string;
  generationModel: string;
  decisionModel: string;
  judgeModel: string;
  passThreshold: string;
  starting: boolean;
  continuing: boolean;
  running: boolean;
  saving: boolean;
  jobStatus: string | null;
  maxAttempts: number;
  attempts: SubflowAttemptView[];
  result: SubflowBuildView | null;
  saved: { key: string; name: string } | null;
  error: string | null;
  onDescriptionChange: (value: string) => void;
  onExampleInputChange: (value: string) => void;
  onGenerationModelChange: (value: string) => void;
  onDecisionModelChange: (value: string) => void;
  onJudgeModelChange: (value: string) => void;
  onPassThresholdChange: (value: string) => void;
  onBuild: () => void;
  onContinue: () => void;
  onSave: () => void;
}

/**
 * The evaluation-driven subflow builder. A plain-language description starts a
 * background build that runs up to five attempts, retrying with the feedback
 * from every prior attempt. Live progress, the chain of thought, and a flow
 * preview are streamed back through a GraphQL subscription.
 */
export function SubflowBuilderCard({
  modelNames,
  description,
  exampleInput,
  generationModel,
  decisionModel,
  judgeModel,
  passThreshold,
  starting,
  continuing,
  running,
  saving,
  jobStatus,
  maxAttempts,
  attempts,
  result,
  saved,
  error,
  onDescriptionChange,
  onExampleInputChange,
  onGenerationModelChange,
  onDecisionModelChange,
  onJudgeModelChange,
  onPassThresholdChange,
  onBuild,
  onContinue,
  onSave,
}: SubflowBuilderCardProps) {
  const busy = starting || continuing || running || saving;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Build a subflow</CardTitle>
        <p className="text-sm text-muted-foreground">
          Describe a task; the generation model drafts a subflow and the
          isolated simulator tests it. Up to five attempts are made, and every
          failure feeds its feedback into the next attempt. Save the result to
          add it to the task builder&apos;s subflow library.
        </p>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {error ? (
          <ErrorState title="Subflow build failed" error={error} />
        ) : null}
        <SubflowBuilderFields
          modelNames={modelNames}
          description={description}
          exampleInput={exampleInput}
          generationModel={generationModel}
          decisionModel={decisionModel}
          judgeModel={judgeModel}
          passThreshold={passThreshold}
          onDescriptionChange={onDescriptionChange}
          onExampleInputChange={onExampleInputChange}
          onGenerationModelChange={onGenerationModelChange}
          onDecisionModelChange={onDecisionModelChange}
          onJudgeModelChange={onJudgeModelChange}
          onPassThresholdChange={onPassThresholdChange}
        />

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={onBuild} disabled={busy}>
            {starting || running ? <Spinner /> : <RefreshCw />}
            {starting ? "Starting…" : running ? "Building…" : "Build and test"}
          </Button>
          {jobStatus === "awaiting_continuation" ? (
            <Button variant="outline" onClick={onContinue} disabled={busy}>
              {continuing ? <Spinner /> : <Play />}
              Continue trying (5 more)
            </Button>
          ) : null}
          {result ? (
            <Button variant="outline" onClick={onSave} disabled={busy}>
              {saving ? <Spinner /> : <Plus />}
              Save to subflow library
            </Button>
          ) : null}
          {jobStatus ? (
            <Badge
              variant={
                jobStatus === "completed"
                  ? "default"
                  : jobStatus === "failed"
                    ? "destructive"
                    : "secondary"
              }
            >
              {jobStatus === "awaiting_continuation"
                ? `out of attempts · ${attempts.length}/${maxAttempts}`
                : jobStatus === "completed"
                  ? `succeeded · ${attempts.length}/${maxAttempts}`
                  : jobStatus === "failed"
                    ? "failed"
                    : `attempt ${Math.max(attempts.length, 1)}/${maxAttempts}`}
            </Badge>
          ) : null}
          {saved ? (
            <Badge variant="default">
              Saved “{saved.name}” · {saved.key}
            </Badge>
          ) : null}
        </div>

        {result ? <SubflowBuildResult result={result} /> : null}

        {attempts.length > 0 ? (
          <Accordion defaultValue={["cot"]}>
            <AccordionItem value="cot">
              <AccordionTrigger>
                Chain of thought &amp; attempts ({attempts.length}/{maxAttempts}
                )
              </AccordionTrigger>
              <AccordionPanel className="flex max-h-120 flex-col gap-2 overflow-auto pb-3">
                {attempts.map((attempt) => (
                  <SubflowAttemptRow
                    key={attempt.attempt}
                    attempt={attempt}
                    active={
                      running &&
                      attempt.attempt === attempts[attempts.length - 1]?.attempt
                    }
                  />
                ))}
              </AccordionPanel>
            </AccordionItem>
          </Accordion>
        ) : null}
      </CardContent>
    </Card>
  );
}
