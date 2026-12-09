import type { XYPosition } from "@xyflow/react";
import type { FlowTask } from "../taskFlowTypes";
import type {
  SubflowDefinition,
  SubflowExit,
  SubflowNode,
  SubflowRow,
} from "../subflowTypes";
import { getSubflowExits, subflowNodeId } from "./subflowGraph";

/**
 * Builds the subflow nodes to display on the canvas: one collapsed subflow
 * node per subflow that has matching tasks on the current canvas.
 */
export function buildSubflowNodes(
  subflows: (SubflowRow | null)[] | null,
  allTasks: FlowTask[],
  positions: Map<number, XYPosition>,
  onOpenSubflow: (id: number) => void,
  onRenameSubflow: (id: number, name: string) => void,
  onDissolveSubflow: (id: number) => void,
  placedSubflowIds?: Set<number>,
): SubflowNode[] {
  const taskIds = new Set(allTasks.map((task) => task.id));
  const nodes: SubflowNode[] = [];

  if (!subflows) return nodes;

  for (const sf of subflows) {
    if (!sf) continue;
    // Subflows with placements are rendered per instance instead.
    if (placedSubflowIds?.has(sf.id)) continue;
    const definition = sf.definition as SubflowDefinition | null;
    if (!definition?.tasks) continue;

    const nestedTaskIds = definition.tasks.filter((task) =>
      taskIds.has(task.id),
    );
    if (nestedTaskIds.length === 0) continue;

    const exits: SubflowExit[] = getSubflowExits(definition);

    nodes.push({
      id: subflowNodeId(sf.id),
      type: "subflow" as const,
      position: positions.get(sf.id) ?? { x: 40, y: 40 },
      data: {
        subflowId: sf.id,
        name: sf.name,
        key: sf.key,
        version: sf.version,
        exits,
        onRename: (name: string) => onRenameSubflow(sf.id, name),
        onOpen: () => onOpenSubflow(sf.id),
        onDissolve: onDissolveSubflow,
      },
    });
  }

  return nodes;
}
