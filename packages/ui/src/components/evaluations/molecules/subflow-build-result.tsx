import { Badge } from "#components/ui/badge";
import { WarningBox } from "../atoms/warning-box";
import { SubflowFlowPreview } from "../subflow-flow-preview";
import type { SubflowBuildView } from "../subflow-build-model";

export function SubflowBuildResult({ result }: { result: SubflowBuildView }) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate font-medium">{result.name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {result.key} · {result.generationModel} / {result.decisionModel} /{" "}
            {result.judgeModel} · attempt {result.attempt}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge variant={result.passed ? "default" : "destructive"}>
            {result.passed ? "pass" : "best attempt"}
          </Badge>
          <Badge variant="secondary">{Math.round(result.score * 100)}%</Badge>
        </div>
      </div>

      <div className="grid gap-2 text-sm">
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Test input
          </p>
          <p className="whitespace-pre-wrap rounded bg-muted p-2 text-xs">
            {result.testInput}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">Expected</p>
          <pre className="max-h-32 overflow-auto rounded bg-muted p-2 text-xs">
            {JSON.stringify(result.expected, null, 2)}
          </pre>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">Output</p>
          <p className="whitespace-pre-wrap rounded bg-muted p-2 text-xs">
            {result.output || "(no output)"}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-muted-foreground">
            Tool calls
          </p>
          <div className="flex flex-wrap gap-1">
            {result.toolCalls.length === 0 ? (
              <span className="text-xs text-muted-foreground">None</span>
            ) : (
              result.toolCalls.map((tool, index) => (
                <Badge key={`${tool}-${index}`} variant="outline">
                  {tool}
                </Badge>
              ))
            )}
          </div>
        </div>
        {result.error ? (
          <p className="text-xs text-destructive">{result.error}</p>
        ) : null}
        <div>
          <p className="text-xs font-medium text-muted-foreground">Metrics</p>
          <pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-xs">
            {JSON.stringify(result.metrics, null, 2)}
          </pre>
        </div>
      </div>

      {result.warnings.length > 0 ? (
        <WarningBox>
          {result.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
        </WarningBox>
      ) : null}

      {result.preview ? (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium">Flow preview</p>
            <p className="text-xs text-muted-foreground">
              How the saved subflow will look in the task builder
            </p>
          </div>
          <SubflowFlowPreview definition={result.preview} />
        </div>
      ) : null}

      <details>
        <summary className="cursor-pointer text-xs font-medium text-muted-foreground">
          Generated definition
        </summary>
        <pre className="max-h-64 overflow-auto rounded bg-muted p-2 text-xs">
          {JSON.stringify(result.definition, null, 2)}
        </pre>
      </details>
    </div>
  );
}
