const SUBFLOW_NODE_PREFIX = "subflow:";

export function subflowNodeId(subflowId: number): string {
  return `${SUBFLOW_NODE_PREFIX}${subflowId}`;
}

export function parseSubflowNodeId(nodeId: string): number | null {
  if (!nodeId.startsWith(SUBFLOW_NODE_PREFIX)) return null;
  const id = Number(nodeId.slice(SUBFLOW_NODE_PREFIX.length));
  return Number.isFinite(id) ? id : null;
}

const SUBFLOW_INSTANCE_NODE_PREFIX = "subflow-instance:";

/** Node id for one placement of a subflow template. */
export function subflowInstanceNodeId(instanceId: number): string {
  return `${SUBFLOW_INSTANCE_NODE_PREFIX}${instanceId}`;
}

export function parseSubflowInstanceNodeId(nodeId: string): number | null {
  if (!nodeId.startsWith(SUBFLOW_INSTANCE_NODE_PREFIX)) return null;
  const id = Number(nodeId.slice(SUBFLOW_INSTANCE_NODE_PREFIX.length));
  return Number.isFinite(id) ? id : null;
}
