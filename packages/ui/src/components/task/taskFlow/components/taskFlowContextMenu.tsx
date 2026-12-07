import {
  ClipboardPaste,
  Copy,
  Download,
  FolderPlus,
  LogIn,
  LogOut,
  Plus,
  Trash2,
} from "lucide-react";
import type { Edge, XYPosition } from "@xyflow/react";
import type { ReactNode } from "react";
import type { FlowContextMenu } from "../taskFlowTypes";
import type { SubflowChoice } from "../subflowTypes";

interface TaskFlowContextMenuProps {
  menu: FlowContextMenu;
  onClose: () => void;
  onInsertOnEdge: (edge: Edge) => void;
  onDeleteEdge: (edge: Edge) => void;
  onAddAtPosition: (position: XYPosition) => void;
  /** Adds an entry-only input marker at the pane position. */
  onAddInput?: (position: XYPosition) => void;
  onCopyTasks: (taskIds: number[]) => void;
  onExportTasks: (taskIds: number[]) => void;
  onDeleteTasks: (taskIds: number[]) => void;
  onPasteTasks: (position: XYPosition) => void;
  onEncapsulateIntoSubflow?: (taskIds: number[]) => void;
  canEncapsulate?: boolean;
  /** Inside a subflow, adds a new named exit boundary node. */
  onAddExit?: () => void;
  /** Hide the add-task actions; defaults to true. */
  allowTaskCreation?: boolean;
  /** Pasting imports non-members, so it is hidden inside a subflow. */
  allowPaste?: boolean;
  /** Templates that can be placed on the current canvas. */
  subflowChoices?: SubflowChoice[];
  onAddSubflow?: (choice: SubflowChoice, position: XYPosition) => void;
}

interface MenuItemProps {
  icon: ReactNode;
  children: ReactNode;
  onSelect: () => void;
  destructive?: boolean;
  disabled?: boolean;
}

const MenuItem = ({
  icon,
  children,
  onSelect,
  destructive = false,
  disabled = false,
}: MenuItemProps) => (
  <button
    type="button"
    role="menuitem"
    disabled={disabled}
    className={`flex w-full cursor-default items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-sm outline-hidden select-none hover:bg-accent focus:bg-accent focus:text-accent-foreground ${
      destructive ? "text-destructive hover:bg-destructive/10" : ""
    } ${disabled ? "opacity-40 pointer-events-none" : ""}`}
    onClick={onSelect}
  >
    {icon}
    {children}
  </button>
);

const TaskFlowContextMenu = ({
  menu,
  onClose,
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
  allowTaskCreation = true,
  allowPaste = true,
  subflowChoices,
  onAddSubflow,
}: TaskFlowContextMenuProps) => {
  const taskCount = menu.kind === "nodes" ? menu.taskIds.length : 0;
  const taskLabel = taskCount === 1 ? "task" : `${taskCount} tasks`;

  return (
    <>
      <div
        className="fixed inset-0 z-40"
        onPointerDown={onClose}
        onContextMenu={(event) => {
          event.preventDefault();
          onClose();
        }}
      />
      <div
        role="menu"
        className="fixed z-50 max-h-[80vh] min-w-44 overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10"
        style={{ left: menu.x, top: menu.y }}
      >
        {menu.kind === "nodes" ? (
          <>
            <MenuItem
              icon={<Copy className="size-4" />}
              onSelect={() => onCopyTasks(menu.taskIds)}
            >
              Copy {taskLabel}
            </MenuItem>
            <MenuItem
              icon={<Download className="size-4" />}
              onSelect={() => onExportTasks(menu.taskIds)}
            >
              Export {taskLabel}
            </MenuItem>
            {onEncapsulateIntoSubflow && canEncapsulate ? (
              <MenuItem
                icon={<FolderPlus className="size-4" />}
                onSelect={() => onEncapsulateIntoSubflow(menu.taskIds)}
              >
                Encapsulate into subflow
              </MenuItem>
            ) : null}
            <MenuItem
              icon={<Trash2 className="size-4" />}
              destructive
              onSelect={() => onDeleteTasks(menu.taskIds)}
            >
              Delete {taskLabel}
            </MenuItem>
          </>
        ) : (
          <>
            {allowTaskCreation ? (
              <MenuItem
                icon={<Plus className="size-4" />}
                onSelect={() => {
                  if (menu.kind === "edge") {
                    onInsertOnEdge(menu.edge);
                  } else {
                    onAddAtPosition(menu.position);
                  }
                }}
              >
                {menu.kind === "edge" ? "Add task between" : "Add task here"}
              </MenuItem>
            ) : null}
            {allowTaskCreation && onAddInput && menu.kind === "pane" ? (
              <MenuItem
                icon={<LogIn className="size-4 text-emerald-600" />}
                onSelect={() => onAddInput(menu.position)}
              >
                Add input
              </MenuItem>
            ) : null}
            {onAddSubflow &&
            subflowChoices &&
            subflowChoices.length > 0 &&
            menu.kind === "pane" ? (
              <div className="my-1 border-t pt-1">
                <p className="px-1.5 pb-0.5 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  Add subflow
                </p>
                {subflowChoices.map((choice) => (
                  <MenuItem
                    key={choice.key}
                    icon={<FolderPlus className="size-4" />}
                    onSelect={() => onAddSubflow(choice, menu.position)}
                  >
                    {choice.name}
                  </MenuItem>
                ))}
              </div>
            ) : null}
            {onAddExit && menu.kind === "pane" ? (
              <MenuItem
                icon={<LogOut className="size-4" />}
                onSelect={onAddExit}
              >
                Add exit node
              </MenuItem>
            ) : null}
            {menu.kind === "edge" ? (
              <MenuItem
                icon={<Trash2 className="size-4" />}
                destructive
                onSelect={() => onDeleteEdge(menu.edge)}
              >
                Delete edge
              </MenuItem>
            ) : allowTaskCreation && allowPaste ? (
              <MenuItem
                icon={<ClipboardPaste className="size-4" />}
                onSelect={() => onPasteTasks(menu.position)}
              >
                Paste tasks
              </MenuItem>
            ) : null}
          </>
        )}
      </div>
    </>
  );
};

export default TaskFlowContextMenu;
