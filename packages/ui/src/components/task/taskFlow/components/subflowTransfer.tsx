"use client";

import { useLazyQuery, useMutation } from "@apollo/client/react";
import {
  EXPORT_SUBFLOW,
  IMPORT_SUBFLOW,
} from "@repo/queries/tasks/subflow-mutations";
import { SUBFLOWS } from "@repo/queries/tasks/subflow-queries";
import { Button } from "#components/ui/button";
import { Spinner } from "#components/ui/spinner";
import { Download, Upload } from "lucide-react";
import { useRef, useState } from "react";
import {
  downloadSubflowFile,
  parseSubflowFile,
} from "../services/subflowTransfer";

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

interface SubflowTransferProps {
  activeSubflowId: number | null;
  /** Called with the new subflow id after a successful import. */
  onImported?: (subflowId: number) => void;
}

/**
 * Downloads the selected subflow as a file, or imports a subflow file. The
 * exported file is the same format used for repository-managed standards.
 */
export function SubflowTransfer({
  activeSubflowId,
  onImported,
}: SubflowTransferProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [exportSubflow, { loading: exporting }] = useLazyQuery(EXPORT_SUBFLOW, {
    fetchPolicy: "network-only",
  });
  const [importSubflow, { loading: importing }] = useMutation(IMPORT_SUBFLOW, {
    refetchQueries: [SUBFLOWS],
  });

  const download = async () => {
    if (activeSubflowId == null) {
      setError("Select a subflow first.");
      return;
    }

    setError(null);
    setNotice(null);

    try {
      const { data } = await exportSubflow({
        variables: { id: activeSubflowId },
      });
      const payload = data?.exportSubflow;
      if (payload == null) {
        throw new Error("The server returned no export data");
      }

      const key =
        typeof payload === "object" &&
        payload !== null &&
        "key" in payload &&
        typeof payload.key === "string"
          ? payload.key
          : "subflow";
      downloadSubflowFile(payload, `${key}.json`);
      setNotice("Subflow exported.");
    } catch (err) {
      setError(messageFrom(err));
    }
  };

  const importFile = async (file: File) => {
    setError(null);
    setNotice(null);

    try {
      const text = await file.text();
      const parsed = parseSubflowFile(text);

      if (!parsed) {
        throw new Error("This is not a Rolodex subflow file");
      }

      const { data } = await importSubflow({ variables: { file: parsed } });
      const imported = data?.importSubflow ?? null;
      if (imported == null) {
        throw new Error("The server returned no import result");
      }

      setNotice(`Imported subflow "${imported.name}".`);
      if (typeof imported.id === "number") onImported?.(imported.id);
    } catch (err) {
      setError(messageFrom(err));
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={exporting || activeSubflowId == null}
        onClick={() => void download()}
      >
        {exporting ? <Spinner /> : <Upload />}
        Export subflow
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={importing}
        onClick={() => fileInput.current?.click()}
      >
        {importing ? <Spinner /> : <Download />}
        Import subflow
      </Button>
      <input
        ref={fileInput}
        type="file"
        accept=".json,application/json"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void importFile(file);
        }}
      />
      {error ? (
        <span className="max-w-100 text-sm text-destructive">{error}</span>
      ) : notice ? (
        <span className="text-sm text-muted-foreground">{notice}</span>
      ) : null}
    </div>
  );
}
