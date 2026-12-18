"use client";

import { Badge } from "#components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { ToolDetails } from "./toolDetails";
import ToolTestPanel from "./toolCard/toolTestPanel";
import type { ToolView } from "./toolCard/tool-test-service";

interface ToolDetailProps {
  tool: ToolView;
}

/**
 * The right-hand pane of the tools page: metadata, schema, and the manual test
 * runner for the selected tool.
 */
export default function ToolDetail({ tool }: ToolDetailProps) {
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2">
            <CardTitle>{tool.name ?? "Unnamed tool"}</CardTitle>
            {tool.key ? <Badge variant="secondary">{tool.key}</Badge> : null}
            <Badge variant="outline">{tool.category ?? "Uncategorised"}</Badge>
          </div>
          {tool.description ? (
            <CardDescription>{tool.description}</CardDescription>
          ) : null}
        </CardHeader>
        <CardContent>
          <ToolDetails tool={tool} showDescription={false} />
        </CardContent>
      </Card>

      <ToolTestPanel key={tool.key ?? tool.name} tool={tool} />
    </div>
  );
}
