import { X } from "lucide-react";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "#components/ui/dialog";
import { formatScore, passedOf } from "../evaluation-utils";
import type { RunResultView } from "../evaluation-types";

interface VerificationResultDialogProps {
  result: RunResultView | null;
  onClose: () => void;
}

export function VerificationResultDialog({
  result,
  onClose,
}: VerificationResultDialogProps) {
  return (
    <Dialog
      open={result !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Verification result</DialogTitle>
          <DialogDescription>
            Overall score {formatScore(result?.summary)}.
            {passedOf(result?.summary)
              ? ` ${passedOf(result?.summary)?.passed}/${passedOf(result?.summary)?.total} cases passed.`
              : ""}
          </DialogDescription>
        </DialogHeader>
        <div className="flex max-h-96 flex-col gap-2 overflow-y-auto">
          {(result?.cases ?? []).map((item) => (
            <div
              key={item.caseId}
              className="flex flex-col gap-1 rounded-md border px-3 py-2 text-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{item.caseName}</span>
                <Badge variant={item.passed ? "default" : "destructive"}>
                  {item.passed ? "pass" : "fail"}
                </Badge>
              </div>
              {item.error ? (
                <p className="text-xs text-destructive">{item.error}</p>
              ) : null}
              <pre className="max-h-40 overflow-auto rounded bg-muted p-2 text-xs">
                {JSON.stringify(item.metrics, null, 2)}
              </pre>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button onClick={onClose}>
            <X />
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
