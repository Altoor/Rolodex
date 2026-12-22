import { Badge } from "#components/ui/badge";

export type RefineMethod =
  | "passthrough"
  | "refined"
  | "scored"
  | "split"
  | "needs_input";

const LABELS: Record<RefineMethod, { label: string; variant: "default" | "secondary" | "outline" }> = {
  passthrough: { label: "Already clear", variant: "secondary" },
  refined: { label: "Refined", variant: "default" },
  scored: { label: "Refined · score checked", variant: "default" },
  split: { label: "Split into tasks", variant: "default" },
  needs_input: { label: "Needs your input", variant: "outline" },
};

/** Atom: the refinement outcome as a single badge. */
export function RefineStatusBadge({ method }: { method: RefineMethod }) {
  const { label, variant } = LABELS[method] ?? LABELS.refined;
  return <Badge variant={variant}>{label}</Badge>;
}
