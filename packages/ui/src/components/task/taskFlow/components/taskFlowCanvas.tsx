import {
  Background,
  BackgroundVariant,
  Controls,
  ReactFlow,
  SelectionMode,
  type Connection,
  type Edge,
  type NodeTypes,
  type OnNodesChange,
  type ReactFlowInstance,
  type XYPosition,
} from "@xyflow/react";
import type { RefObject } from "react";
import type { FlowContextMenu } from "../taskFlowTypes";
import { isValidConnection } from "../services/connection";
import TaskFlowContextMenu from "./taskFlowContextMenu";
import type { CanvasNode, SubflowChoice } from "../subflowTypes";

interface TaskFlowCanvasProps {
  nodes: CanvasNode[];
  edges: Edge[];
  nodeTypes: NodeTypes;
  onNodesChange: OnNodesChange<CanvasNode>;
  onNodeDragStop?: (event: MouseEvent | TouchEvent, node: CanvasNode) => void;
  onConnect: (connection: Connection) => void;
  onReconnect: (oldEdge: Edge, connection: Connection) => void;
  onEdgesDelete: (edges: Edge[]) => void;
  onDelete: (args: { nodes: CanvasNode[]; edges: Edge[] }) => void;
  onNodeClick: (event: React.MouseEvent, node: CanvasNode) => void;
  onNodeDoubleClick: (event: React.MouseEvent, node: CanvasNode) => void;
  onNodeContextMenu: (event: React.MouseEvent, node: CanvasNode) => void;
  onSelectionContextMenu?: (
    event: React.MouseEvent,
    nodes: CanvasNode[],
  ) => void;
  onEdgeContextMenu: (event: React.MouseEvent, edge: Edge) => void;
  onPaneContextMenu: (event: MouseEvent | React.MouseEvent) => void;
  onInit: (instance: ReactFlowInstance<CanvasNode, Edge>) => void;
  containerRef: RefObject<HTMLDivElement | null>;
  contextMenu: FlowContextMenu | null;
  onCloseContextMenu: () => void;
  onInsertOnEdge: (edge: Edge) => void;
  onDeleteEdge: (edge: Edge) => void;
  onAddAtPosition: (position: XYPosition) => void;
  onAddInput?: (position: XYPosition) => void;
  onCopyTasks: (taskIds: number[]) => void;
  onExportTasks: (taskIds: number[]) => void;
  onDeleteTasks: (taskIds: number[]) => void;
  onPasteTasks: (position: XYPosition) => void;
  onEncapsulateIntoSubflow?: (taskIds: number[]) => void;
  canEncapsulate?: boolean;
  onAddExit?: () => void;
  allowTaskCreation?: boolean;
  allowPaste?: boolean;
  /** Subflows that can be placed from the pane context menu. */
  subflowChoices?: SubflowChoice[];
  onAddSubflow?: (choice: SubflowChoice, position: XYPosition) => void;
}

const TaskFlowCanvas = ({
  nodes,
  edges,
  nodeTypes,
  onNodesChange,
  onNodeDragStop,
  onConnect,
  onReconnect,
  onEdgesDelete,
  onDelete,
  onNodeClick,
  onNodeDoubleClick,
  onNodeContextMenu,
  onSelectionContextMenu,
  onEdgeContextMenu,
  onPaneContextMenu,
  onInit,
  containerRef,
  contextMenu,
  onCloseContextMenu,
  onInsertOnEdge,
  onDeleteEdge,
  onAddAtPosition,
  onAddInput,
  onCopyTasks,
  onExportTasks,
  onDeleteTasks,
  onPasteTasks,
  onEncapsulateIntoSubflow,
  canEncapsulate,
  onAddExit,
  allowTaskCreation,
  allowPaste,
  subflowChoices,
  onAddSubflow,
}: TaskFlowCanvasProps) => (
  <div
    ref={containerRef}
    className="relative min-h-0 flex-1 overflow-hidden rounded-lg border bg-background"
  >
    <ReactFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      onNodesChange={onNodesChange}
      onNodeDragStop={onNodeDragStop}
      onConnect={onConnect}
      onReconnect={onReconnect}
      onEdgesDelete={onEdgesDelete}
      onDelete={onDelete}
      onNodeClick={onNodeClick}
      onNodeDoubleClick={onNodeDoubleClick}
      onNodeContextMenu={onNodeContextMenu}
      onSelectionContextMenu={onSelectionContextMenu}
      onEdgeContextMenu={onEdgeContextMenu}
      onPaneContextMenu={onPaneContextMenu}
      onPaneClick={onCloseContextMenu}
      onMoveStart={onCloseContextMenu}
      onInit={onInit}
      isValidConnection={isValidConnection}
      deleteKeyCode={["Backspace", "Delete"]}
      selectionOnDrag
      selectionMode={SelectionMode.Partial}
      panOnDrag={[1]}
      multiSelectionKeyCode={["Meta", "Control", "Shift"]}
      minZoom={0.1}
      fitView
      fitViewOptions={{ padding: 0.2 }}
    >
      <Background variant={BackgroundVariant.Dots} />
      <Controls />
    </ReactFlow>

    {contextMenu ? (
      <TaskFlowContextMenu
        menu={contextMenu}
        onClose={onCloseContextMenu}
        onInsertOnEdge={onInsertOnEdge}
        onDeleteEdge={onDeleteEdge}
        onAddAtPosition={onAddAtPosition}
        onAddInput={onAddInput}
        onCopyTasks={onCopyTasks}
        onExportTasks={onExportTasks}
        onDeleteTasks={onDeleteTasks}
        onPasteTasks={onPasteTasks}
        onEncapsulateIntoSubflow={onEncapsulateIntoSubflow}
        canEncapsulate={canEncapsulate}
        onAddExit={onAddExit}
        allowTaskCreation={allowTaskCreation}
        allowPaste={allowPaste}
        subflowChoices={subflowChoices}
        onAddSubflow={onAddSubflow}
      />
    ) : null}
  </div>
);

export default TaskFlowCanvas;
