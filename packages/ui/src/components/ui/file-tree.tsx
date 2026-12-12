"use client";

import {
  createContext,
  useContext,
  type ComponentProps,
  type ReactNode,
} from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "cn";
import { Collapsible, CollapsibleContent } from "#components/ui/collapsible";

interface FileTreeContextValue {
  selectedValues: ReadonlySet<string>;
  onSelect?: (value: string, event: React.MouseEvent<HTMLElement>) => void;
}

const FileTreeContext = createContext<FileTreeContextValue>({
  selectedValues: new Set<string>(),
});

interface FileTreeProps extends Omit<
  ComponentProps<"div">,
  "onSelect" | "children"
> {
  /** Single-selection shorthand; kept for simple consumers. */
  selectedValue?: string;
  /** All selected row values. Takes precedence over `selectedValue`. */
  selectedValues?: ReadonlySet<string>;
  onSelect?: (value: string, event: React.MouseEvent<HTMLElement>) => void;
  children?: ReactNode;
}

function FileTree({
  selectedValue,
  selectedValues,
  onSelect,
  className,
  children,
  ...props
}: FileTreeProps) {
  const resolvedSelection =
    selectedValues ??
    (selectedValue === undefined
      ? new Set<string>()
      : new Set<string>([selectedValue]));

  return (
    <FileTreeContext.Provider
      value={{ selectedValues: resolvedSelection, onSelect }}
    >
      <div
        role="tree"
        aria-multiselectable="true"
        data-slot="file-tree"
        className={cn("flex w-full flex-col gap-0.5 text-sm", className)}
        {...props}
      >
        {children}
      </div>
    </FileTreeContext.Provider>
  );
}

const rowClassName =
  "group/file-tree-row flex min-w-0 flex-1 items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50";

const selectedRowClassName = "bg-muted font-medium text-foreground";

interface FileTreeFolderProps {
  /** Display name for the folder. */
  name: string;
  /** Stable value passed to onSelect; usually the entry id as a string. */
  value: string;
  icon?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  className?: string;
  /** Highlights the folder while files are dragged over it. */
  dropTarget?: boolean;
  onDragOver?: ComponentProps<"div">["onDragOver"];
  onDragLeave?: ComponentProps<"div">["onDragLeave"];
  onDrop?: ComponentProps<"div">["onDrop"];
  /** Drag source handlers for moving the row (or the selected rows). */
  draggable?: boolean;
  onDragStart?: ComponentProps<"button">["onDragStart"];
  onDragEnd?: ComponentProps<"button">["onDragEnd"];
  onKeyDown?: ComponentProps<"button">["onKeyDown"];
}

function FileTreeFolder({
  name,
  value,
  icon,
  actions,
  children,
  open,
  defaultOpen,
  onOpenChange,
  className,
  dropTarget,
  onDragOver,
  onDragLeave,
  onDrop,
  draggable,
  onDragStart,
  onDragEnd,
  onKeyDown,
}: FileTreeFolderProps) {
  const { selectedValues, onSelect } = useContext(FileTreeContext);
  const selected = selectedValues.has(value);

  return (
    <Collapsible
      open={open}
      defaultOpen={defaultOpen}
      onOpenChange={(nextOpen) => onOpenChange?.(nextOpen)}
    >
      <div onDragOver={onDragOver} onDragLeave={onDragLeave} onDrop={onDrop}>
        <div
          className={cn(
            "flex items-center gap-1 rounded-md",
            dropTarget && "bg-primary/10 ring-1 ring-primary/40",
          )}
        >
          <button
            type="button"
            aria-label={open ? `Collapse ${name}` : `Expand ${name}`}
            aria-expanded={open}
            className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring/50"
            onClick={() => onOpenChange?.(!open)}
          >
            <ChevronRight
              className={cn(
                "size-3.5 transition-transform",
                open && "rotate-90",
              )}
            />
          </button>
          <button
            type="button"
            role="treeitem"
            aria-selected={selected}
            aria-expanded={open}
            data-file-tree-value={value}
            draggable={draggable}
            onDragStart={onDragStart}
            onDragEnd={onDragEnd}
            onKeyDown={onKeyDown}
            className={cn(
              rowClassName,
              selected && selectedRowClassName,
              className,
            )}
            onClick={(event) => onSelect?.(value, event)}
          >
            <FileTreeIcon>{icon}</FileTreeIcon>
            <FileTreeName>{name}</FileTreeName>
          </button>
          {actions ? <FileTreeActions>{actions}</FileTreeActions> : null}
        </div>
        <CollapsibleContent>
          <div className="ml-3 flex flex-col gap-0.5 border-l pl-2">
            {children}
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}

interface FileTreeFileProps {
  /** Display name for the file. */
  name: string;
  /** Stable value passed to onSelect; usually the entry id as a string. */
  value: string;
  icon?: ReactNode;
  actions?: ReactNode;
  className?: string;
  draggable?: boolean;
  onDragStart?: ComponentProps<"button">["onDragStart"];
  onDragEnd?: ComponentProps<"button">["onDragEnd"];
  onKeyDown?: ComponentProps<"button">["onKeyDown"];
  onDragOver?: ComponentProps<"div">["onDragOver"];
  onDragLeave?: ComponentProps<"div">["onDragLeave"];
  onDrop?: ComponentProps<"div">["onDrop"];
}

function FileTreeFile({
  name,
  value,
  icon,
  actions,
  className,
  draggable,
  onDragStart,
  onDragEnd,
  onKeyDown,
  onDragOver,
  onDragLeave,
  onDrop,
}: FileTreeFileProps) {
  const { selectedValues, onSelect } = useContext(FileTreeContext);
  const selected = selectedValues.has(value);

  return (
    <div
      className="flex items-center gap-1"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      <button
        type="button"
        role="treeitem"
        aria-selected={selected}
        data-file-tree-value={value}
        draggable={draggable}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        onKeyDown={onKeyDown}
        className={cn(
          rowClassName,
          selected && selectedRowClassName,
          className,
        )}
        onClick={(event) => onSelect?.(value, event)}
      >
        <span className="size-3.5 shrink-0" aria-hidden="true" />
        <FileTreeIcon>{icon}</FileTreeIcon>
        <FileTreeName>{name}</FileTreeName>
      </button>
      {actions ? <FileTreeActions>{actions}</FileTreeActions> : null}
    </div>
  );
}

function FileTreeIcon({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="file-tree-icon"
      className={cn(
        "flex size-4 shrink-0 items-center justify-center text-muted-foreground",
        className,
      )}
      {...props}
    />
  );
}

function FileTreeName({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="file-tree-name"
      className={cn("min-w-0 flex-1 truncate", className)}
      {...props}
    />
  );
}

function FileTreeActions({ className, ...props }: ComponentProps<"span">) {
  return (
    <span
      data-slot="file-tree-actions"
      className={cn("ml-auto flex shrink-0 items-center gap-0.5", className)}
      {...props}
    />
  );
}

export {
  FileTree,
  FileTreeFolder,
  FileTreeFile,
  FileTreeIcon,
  FileTreeName,
  FileTreeActions,
};
