"use client";

import { useQuery } from "@apollo/client/react";
import { TOOLS } from "@repo/queries/tools/tool-queries";
import { useCallback, useEffect, useMemo, useState } from "react";
import { AuthGate } from "../components/auth/auth-gate";
import { EmptyState } from "#components/feedback/empty-state";
import { ErrorState } from "#components/feedback/error-state";
import { LoadingState } from "#components/feedback/loading-state";
import { PageContainer } from "#components/layout/page-container";
import { PageHeader } from "#components/layout/page-header";
import { Button } from "#components/ui/button";
import { getQueryParam, setQueryParam } from "#lib/queryParams";
import ToolBrowser from "../components/tools/toolBrowser";
import ToolDetail from "../components/tools/toolDetail";
import type { ToolView } from "../components/tools/toolCard/tool-test-service";
import { toolIdentity } from "../components/tools/toolCard/tool-test-service";

const TOOL_QUERY_PARAM = "tool";

export default function ToolsPage() {
  return (
    <AuthGate>
      <ToolsPageContent />
    </AuthGate>
  );
}

function ToolsPageContent() {
  const { data, error, loading } = useQuery(TOOLS);
  const tools = useMemo(() => data?.tools ?? [], [data]);

  const [selectedKey, setSelectedKey] = useState<string | undefined>(() =>
    getQueryParam(TOOL_QUERY_PARAM),
  );

  // Keep browser back/forward in sync with the ?tool= deep link.
  useEffect(() => {
    const syncFromUrl = () => {
      setSelectedKey(getQueryParam(TOOL_QUERY_PARAM));
    };

    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const selectedTool = useMemo(() => {
    if (!selectedKey) return tools[0];
    return tools.find((tool) => toolIdentity(tool) === selectedKey);
  }, [selectedKey, tools]);

  const selectTool = useCallback((tool: ToolView) => {
    const key = toolIdentity(tool);
    setSelectedKey(key);
    setQueryParam(TOOL_QUERY_PARAM, key);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedKey(undefined);
    setQueryParam(TOOL_QUERY_PARAM, undefined);
  }, []);

  const selectedIdentity = selectedTool
    ? toolIdentity(selectedTool)
    : undefined;

  return (
    <PageContainer>
      <PageHeader
        title="Tools"
        description="Inspect, configure, and test the tools that tool tasks can run."
      />

      {loading ? (
        <LoadingState label="Loading tools…" />
      ) : error ? (
        <ErrorState title="Could not load tools" error={error} />
      ) : tools.length === 0 ? (
        <EmptyState
          title="No tools available"
          description="The tool registry is empty."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] lg:items-start">
          <div className="min-w-0 lg:sticky lg:top-4">
            <ToolBrowser
              tools={tools}
              selectedKey={selectedIdentity}
              onSelect={selectTool}
            />
          </div>

          <div className="min-w-0">
            {selectedTool ? (
              <ToolDetail tool={selectedTool} />
            ) : (
              <EmptyState
                title="Tool not found"
                description={`No tool with the key “${selectedKey}” is available.`}
                action={
                  <Button type="button" onClick={clearSelection}>
                    Show the first tool
                  </Button>
                }
              />
            )}
          </div>
        </div>
      )}
    </PageContainer>
  );
}
