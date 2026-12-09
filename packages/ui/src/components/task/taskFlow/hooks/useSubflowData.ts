import { useMemo } from "react";
import { useQuery } from "@apollo/client/react";
import {
  SUBFLOWS,
  SUBFLOW_INSTANCES,
} from "@repo/queries/tasks/subflow-queries";
import { STANDARD_FLOWS } from "@repo/queries/tasks/standard-flow-queries";
import type { SubflowInstanceRow, SubflowRow } from "../subflowTypes";

/** Library, catalog, and placement data used by the task-flow canvas. */
export function useSubflowData() {
  const { data, loading } = useQuery(SUBFLOWS);
  const { data: instanceData, loading: instancesLoading } =
    useQuery(SUBFLOW_INSTANCES);
  const { data: catalogData } = useQuery(STANDARD_FLOWS);

  const subflows = useMemo<SubflowRow[]>(
    () =>
      ((data as { subflows?: (SubflowRow | null)[] | null })?.subflows ?? [])
        .filter((sf): sf is SubflowRow => sf != null),
    [data],
  );

  /** Published standards, including keys whose library copy was deleted. */
  const standards = useMemo<Array<{ key: string; name: string }>>(
    () =>
      (
        (catalogData as
          | {
              standardFlows?:
                | Array<{ key?: string | null; name?: string | null } | null>
                | null;
            }
          | undefined)?.standardFlows ?? []
      ).flatMap((flow) =>
        flow?.key != null
          ? [{ key: flow.key, name: flow.name ?? flow.key }]
          : [],
      ),
    [catalogData],
  );

  const instances = useMemo<SubflowInstanceRow[]>(
    () =>
      (
        (instanceData as
          | { subflowInstances?: (SubflowInstanceRow | null)[] | null }
          | undefined)?.subflowInstances ?? []
      ).filter((instance): instance is SubflowInstanceRow => instance != null),
    [instanceData],
  );

  return {
    subflows,
    standards,
    instances,
    loading: loading || instancesLoading,
  };
}
