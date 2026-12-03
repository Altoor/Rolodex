"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { SUBFLOWS } from "@repo/queries/tasks/subflow-queries";
import { STANDARD_FLOWS } from "@repo/queries/tasks/standard-flow-queries";
import { PUBLISH_STANDARD_FLOW_FROM_SUBFLOW } from "@repo/queries/tasks/standard-flow-mutations";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { ErrorState } from "#components/feedback/error-state";
import { EmptyState } from "#components/feedback/empty-state";
import { Input } from "#components/ui/input";
import { Label } from "#components/ui/label";
import { LoadingState } from "#components/feedback/loading-state";
import { Spinner } from "#components/ui/spinner";

export function AdminStandardFlowsContainer() {
  const catalog = useQuery(STANDARD_FLOWS, {
    fetchPolicy: "cache-and-network",
  });
  const subflows = useQuery(SUBFLOWS, { fetchPolicy: "cache-and-network" });
  const [publish, { loading: publishing }] = useMutation(
    PUBLISH_STANDARD_FLOW_FROM_SUBFLOW,
    { refetchQueries: [STANDARD_FLOWS, SUBFLOWS] },
  );

  const [subflowId, setSubflowId] = useState("");
  const [key, setKey] = useState("");
  const [notes, setNotes] = useState("");
  const [applyToUsers, setApplyToUsers] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [message, setMessage] = useState<string | null>(null);

  const options = useMemo(
    () => (subflows.data?.subflows ?? []).filter((row) => row != null),
    [subflows.data],
  );

  const submit = async () => {
    const id = Number(subflowId);
    if (!Number.isFinite(id) || id <= 0) {
      setError("Choose a subflow to publish.");
      return;
    }

    setError(null);
    setMessage(null);
    try {
      const result = await publish({
        variables: {
          subflowId: id,
          key: key.trim() || undefined,
          notes: notes.trim() || undefined,
          applyToUsers,
        },
      });
      const published = result.data?.publishStandardFlowFromSubflow;
      const file =
        published?.filePath != null ? ` Wrote ${published.filePath}.` : "";
      setMessage(
        published?.created
          ? `Published ${published.flow?.key ?? "standard flow"} v${published.version?.version ?? "?"}.${file}`
          : `That content is already the current standard version.${file}`,
      );
      if (published?.fileWarning) setError(published.fileWarning);
      setNotes("");
    } catch (err) {
      setError(err);
    }
  };

  if (catalog.loading && !catalog.data) {
    return <LoadingState label="Loading standard flows…" />;
  }

  if (catalog.error) {
    return (
      <ErrorState
        title="Could not load the standard flow catalog"
        error={catalog.error}
        onRetry={() => void catalog.refetch()}
      />
    );
  }

  const flows = catalog.data?.standardFlows ?? [];

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Standard flow catalog</CardTitle>
          <CardDescription>
            Publish an existing subflow as an immutable standard version. New
            versions are added to every account automatically; customized copies
            are only offered for review.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {error ? (
            <ErrorState
              title="Could not publish the standard flow"
              error={error}
            />
          ) : null}
          {message ? (
            <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 px-3 py-2 text-sm">
              {message}
            </p>
          ) : null}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="standard-flow-subflow">Source subflow</Label>
              <select
                id="standard-flow-subflow"
                className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                value={subflowId}
                onChange={(event) => setSubflowId(event.target.value)}
              >
                <option value="">Choose a subflow…</option>
                {options.map((subflow) => (
                  <option key={subflow.id} value={String(subflow.id)}>
                    {subflow.name} ({subflow.key} v{subflow.version})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="standard-flow-key">Catalog key (optional)</Label>
              <Input
                id="standard-flow-key"
                value={key}
                placeholder="defaults to the subflow key"
                onChange={(event) => setKey(event.target.value)}
              />
            </div>

            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="standard-flow-notes">Release notes</Label>
              <Input
                id="standard-flow-notes"
                value={notes}
                placeholder="What changed in this version?"
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={applyToUsers}
                onChange={(event) => setApplyToUsers(event.target.checked)}
              />
              Apply safely to existing users
            </label>
            <Button disabled={publishing} onClick={() => void submit()}>
              {publishing ? <Spinner /> : null}
              Publish version
            </Button>
          </div>

          {options.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Create a subflow on the task queue page to publish it here.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Published standards</CardTitle>
          <CardDescription>
            Each key keeps a stable identity. Existing versions are never
            edited; publishing adds a new version.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {flows.length === 0 ? (
            <EmptyState
              title="No standard flows"
              description="The built-in catalog is seeded on startup."
            />
          ) : (
            flows.flatMap((flow) => {
              const latest = flow.latestVersion;
              if (!latest || latest.version == null) return [];
              return [
                <div
                  key={flow.key}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-medium">
                        {flow.name}
                      </p>
                      <Badge variant="outline">{flow.kind}</Badge>
                      <Badge variant="secondary">v{latest.version}</Badge>
                    </div>
                    <p className="truncate text-xs text-muted-foreground">
                      {flow.key} · {flow.versionCount ?? 0} version
                      {flow.versionCount === 1 ? "" : "s"}
                      {latest.notes ? ` · ${latest.notes}` : ""}
                    </p>
                  </div>
                </div>,
              ];
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
