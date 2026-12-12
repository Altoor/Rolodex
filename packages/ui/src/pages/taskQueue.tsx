"use client";
import { useMutation } from "@apollo/client/react";
import { UPDATE_USER_SETTINGS } from "@repo/queries/user/user-mutations";
import { ME } from "@repo/queries/user/users-queries";
import { useCallback, useEffect, useState } from "react";
import { AuthGate } from "../components/auth/auth-gate";
import { useAuth } from "../components/auth/auth-provider";
import { PageContainer } from "#components/layout/page-container";
import { PageHeader } from "#components/layout/page-header";
import TaskBuilder from "#components/task/taskBuilder/taskBuilder";
import TaskFlow from "#components/task/taskFlow/taskFlow";
import TaskList from "#components/task/taskList/taskList";
import { StandardFlowUpdates } from "#components/task/standardFlows/standard-flow-updates";
import { getQueryParam, setQueryParam } from "#lib/queryParams";

const TASK_QUERY_PARAM = "taskId";

export default function TaskQueuePage() {
  return (
    <AuthGate>
      <TaskQueuePageContent />
    </AuthGate>
  );
}

function initialTaskId(): number | undefined {
  const value = getQueryParam(TASK_QUERY_PARAM);
  if (!value || !/^\d+$/.test(value)) return undefined;
  const parsed = Number(value);
  return parsed > 0 ? parsed : undefined;
}

function TaskQueuePageContent() {
  const { user } = useAuth();
  const [selectedTaskId, setSelectedTaskId] = useState<number | undefined>(
    initialTaskId,
  );
  const [updateSettings] = useMutation(UPDATE_USER_SETTINGS, {
    refetchQueries: [ME],
  });

  const defaultTaskId = user?.settings?.defaultTaskId ?? null;

  // Keep the ?taskId= deep link in step with the canvas and inspector.
  const selectTask = useCallback((taskId: number | undefined) => {
    setSelectedTaskId(taskId);
    setQueryParam(TASK_QUERY_PARAM, taskId);
  }, []);

  useEffect(() => {
    const syncFromUrl = () => {
      setSelectedTaskId(initialTaskId());
    };

    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  const setDefaultTask = (taskId: number) => {
    if (defaultTaskId === taskId) return;

    void updateSettings({ variables: { defaultTaskId: taskId } });
  };

  return (
    <PageContainer className="max-w-none">
      <PageHeader
        title="Task queue"
        description="Design tasks, wire their results, and inspect the flow."
      />
      <div className="mb-4">
        <StandardFlowUpdates />
      </div>

      <div className="flex flex-col gap-4 xl:flex-row xl:items-start">
        {/* Canvas and its run controls stay in one column so the graph gets
            the remaining width on large screens. */}
        <section className="flex h-[70vh] min-h-96 flex-col gap-2 xl:h-[calc(100dvh-15rem)] xl:min-h-130 xl:flex-1">
          <h2 className="text-sm font-medium">Flow canvas</h2>
          <div className="flex min-h-0 flex-1 flex-col">
            <TaskFlow
              selectedTaskId={selectedTaskId}
              onSelectTaskId={selectTask}
              defaultTaskId={defaultTaskId}
              onDefaultTaskChange={setDefaultTask}
            />
          </div>
        </section>

        {/* Inspector: searchable task list plus the editor for the selection. */}
        <aside className="flex w-full flex-col gap-4 xl:w-[32rem] xl:shrink-0">
          <div className="flex flex-col gap-0.5">
            <h2 className="text-sm font-medium">Inspector</h2>
            <p className="text-xs text-muted-foreground">
              Search tasks or edit the selected task.
            </p>
          </div>
          <TaskList
            selectedTaskId={selectedTaskId}
            setSelectedTaskId={selectTask}
          />
          <TaskBuilder
            key={selectedTaskId ?? "new-task"}
            selectedTaskId={selectedTaskId}
            onSelectTaskId={selectTask}
          />
        </aside>
      </div>
    </PageContainer>
  );
}
