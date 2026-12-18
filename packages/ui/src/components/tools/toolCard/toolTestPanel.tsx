"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { FormProvider, useForm } from "react-hook-form";
import { useMutation } from "@apollo/client/react";
import { TEST_TOOL } from "@repo/queries/tools/tool-mutations";
import type { ToolView } from "./tool-test-service";
import {
  buildTestToolVariables,
  ToolTestInputError,
  type ToolTestInputs,
} from "./tool-test-service";
import ToolTestForm from "./components/toolTestForm";
import ToolTestResult from "./components/toolTestResult";

interface ToolTestPanelProps {
  tool: ToolView;
}

/** Runs a tool with a hand-written state and shows the mutation result. */
export default function ToolTestPanel({ tool }: ToolTestPanelProps) {
  const [testTool, { data, error, loading }] = useMutation(TEST_TOOL);

  const methods = useForm<ToolTestInputs>({
    defaultValues: {
      state: "",
      toolConfig: tool.exampleConfig
        ? JSON.stringify(tool.exampleConfig, null, 2)
        : "",
      toolState: "[]",
      outputType: "normal",
      model: "",
      decisionModel: "",
    },
  });

  const onSubmit = methods.handleSubmit(async (inputs) => {
    try {
      await testTool({ variables: buildTestToolVariables(tool, inputs) });
    } catch (err) {
      if (err instanceof ToolTestInputError) {
        methods.setError(err.field, { message: err.message });
        return;
      }

      methods.setError("root", {
        message: err instanceof Error ? err.message : String(err),
      });
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Test tool</CardTitle>
        <CardDescription>
          Run this tool against a state. Tools can create, update, or delete
          real data.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <FormProvider {...methods}>
          <ToolTestForm
            tool={tool}
            onSubmit={onSubmit}
            loading={loading}
            error={error}
          />
        </FormProvider>

        <ToolTestResult tool={tool} result={data?.testTool} />
      </CardContent>
    </Card>
  );
}
