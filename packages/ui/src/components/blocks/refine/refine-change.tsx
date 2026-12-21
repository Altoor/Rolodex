import { ArrowRight } from "lucide-react";

interface RefineChangeProps {
  original: string;
  refined: string;
  changed: boolean;
}

/** Molecule: the original state next to the refined instruction. */
export function RefineChange({
  original,
  refined,
  changed,
}: RefineChangeProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
      <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-md border bg-muted/40 p-2">
        <span className="text-xs font-medium text-muted-foreground">
          Original
        </span>
        <p className="text-sm whitespace-pre-wrap break-words">{original}</p>
      </div>
      {changed ? (
        <>
          <span className="flex items-center justify-center text-muted-foreground">
            <ArrowRight className="size-4" aria-hidden />
          </span>
          <div className="flex min-w-0 flex-1 flex-col gap-1 rounded-md border border-primary/30 bg-primary/5 p-2">
            <span className="text-xs font-medium text-muted-foreground">
              Refined
            </span>
            <p className="text-sm whitespace-pre-wrap break-words">{refined}</p>
          </div>
        </>
      ) : null}
    </div>
  );
}
