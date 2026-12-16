"use client";

import { useQuery } from "@apollo/client/react";
import { APP_SETTINGS } from "@repo/queries/settings/app-settings-queries";
import { TASKS } from "@repo/queries/tasks/task-queries";
import { useMemo, useRef } from "react";
import { useAuth } from "../auth/auth-provider";
import { useLandingComposer } from "./use-landing-composer";
import { useLandingRuns } from "./use-landing-runs";

/**
 * Composes the landing page container state: auth, task list, composer, and
 * the live run streams. The page itself stays presentational.
 */
export function useLandingPage() {
  const { user, loading: authLoading } = useAuth();
  const loggedIn = !!user;
  const userId = user?.id ?? null;

  const { data: tasksData, loading: tasksLoading } = useQuery(TASKS, {
    skip: !loggedIn,
  });
  const { data: appSettingsData, loading: appSettingsLoading } = useQuery(
    APP_SETTINGS,
    { skip: !loggedIn },
  );
  const tasks = useMemo(() => tasksData?.tasks ?? [], [tasksData]);

  const runStream = useLandingRuns({ userId, loggedIn });
  // A user's own default wins; otherwise inherit the installation default.
  const defaultTaskId =
    user?.settings?.defaultTaskId ??
    appSettingsData?.appSettings?.defaultTaskId ??
    null;
  const resetComposerRef = useRef<() => void>(() => {});

  const composer = useLandingComposer({
    tasks,
    tasksLoading: tasksLoading || appSettingsLoading,
    defaultTaskId,
    resetRef: resetComposerRef,
    onTrackedStep: runStream.trackStep,
    onOpenRun: runStream.openRun,
  });

  return {
    authLoading,
    loggedIn,
    tasks,
    composer,
    runs: runStream.state,
  };
}
