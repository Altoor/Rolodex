import { Upload, X } from "lucide-react";
import { cn } from "cn";
import {
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from "#components/ui/accordion";
import { Badge } from "#components/ui/badge";
import { Button } from "#components/ui/button";
import { CheckboxField } from "#components/ui/checkbox-field";
import { FieldDescription } from "#components/ui/field";
import { Spinner } from "#components/ui/spinner";
import { useFileDrop } from "../../files/use-file-drop";
import { formatBytes } from "../evaluation-utils";
import type {
  AttachmentDraft,
  EvaluationFileOption,
  EvaluationFormState,
} from "../evaluation-types";

interface EvaluationFilesSectionProps {
  form: EvaluationFormState;
  files: EvaluationFileOption[];
  attachmentBusy: boolean;
  onChange: <K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) => void;
  onAddFiles: (files: File[]) => void;
  onRemoveAttachment: (attachment: AttachmentDraft) => void;
}

export function EvaluationFilesSection({
  form,
  files,
  attachmentBusy,
  onChange,
  onAddFiles,
  onRemoveAttachment,
}: EvaluationFilesSectionProps) {
  const { dragging, dropProps } = useFileDrop({
    disabled: attachmentBusy,
    onFiles: onAddFiles,
    onDirectory: () => undefined,
  });

  return (
    <AccordionItem value="files">
      <AccordionTrigger>
        <span className="flex items-center gap-2">
          Files added to tool state
          <Badge variant="secondary">
            {form.attachments.length + form.fileIds.length}
          </Badge>
        </span>
      </AccordionTrigger>
      <AccordionPanel className="flex flex-col gap-3 pb-3">
        <div
          {...dropProps}
          className={cn(
            "flex flex-col items-center gap-1.5 rounded-lg border border-dashed p-4 text-center transition-colors",
            dragging && "border-primary bg-primary/5",
            attachmentBusy && "opacity-60",
          )}
        >
          {attachmentBusy ? (
            <Spinner />
          ) : (
            <Upload className="size-5 text-muted-foreground" />
          )}
          <p className="text-sm font-medium">
            {attachmentBusy
              ? "Uploading…"
              : dragging
                ? "Drop to attach"
                : "Drop text files here"}
          </p>
          <p className="text-xs text-muted-foreground">
            Stored with this evaluation, not in the shared Files tree. They are
            removed with the evaluation.
          </p>
          <label className="cursor-pointer text-xs font-medium underline underline-offset-4">
            Choose files
            <input
              type="file"
              multiple
              className="hidden"
              onChange={(event) => {
                const selected = Array.from(event.target.files ?? []);
                event.target.value = "";
                onAddFiles(selected);
              }}
            />
          </label>
        </div>

        {form.attachments.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            {form.attachments.map((attachment, index) => (
              <div
                key={attachment.id ?? `pending-${index}-${attachment.name}`}
                className="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm">{attachment.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {attachment.id == null ? "New" : "Saved"} ·{" "}
                    {formatBytes(attachment.size)}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onRemoveAttachment(attachment)}
                  aria-label={`Remove ${attachment.name}`}
                >
                  <X />
                </Button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex flex-col gap-2">
          <p className="text-xs font-medium text-muted-foreground">
            Or select an existing Files entry
          </p>
          {files.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No readable text files are available.
            </p>
          ) : (
            <div className="grid max-h-40 gap-2 overflow-y-auto rounded-md border p-2 sm:grid-cols-2">
              {files.map((file) => (
                <CheckboxField
                  key={file.id}
                  label={file.name}
                  description={file.path}
                  checked={form.fileIds.includes(file.id)}
                  onCheckedChange={(checked) =>
                    onChange(
                      "fileIds",
                      checked
                        ? [...form.fileIds, file.id]
                        : form.fileIds.filter((id) => id !== file.id),
                    )
                  }
                />
              ))}
            </div>
          )}
        </div>
        <FieldDescription>
          Files are exposed to templates as <code>{"{{files.0.text}}"}</code>{" "}
          and <code>{"{{files.0.name}}"}</code>.
        </FieldDescription>
      </AccordionPanel>
    </AccordionItem>
  );
}
