"use client";

import { useState } from "react";
import { useMutation } from "@apollo/client/react";
import {
  EVALUATIONS,
  EVALUATION_STATS,
} from "@repo/queries/evaluations/evaluation-queries";
import {
  CREATE_EVALUATION,
  CREATE_EVALUATION_ATTACHMENT,
  DELETE_EVALUATION,
  DELETE_EVALUATION_ATTACHMENT,
  UPDATE_EVALUATION,
} from "@repo/queries/evaluations/evaluation-mutations";
import {
  buildExpected,
  EMPTY_FORM,
  expectedIsEmpty,
  formatBytes,
  formFromEvaluation,
  MAX_EVALUATION_FILE_BYTES,
  numberOrNull,
  parseToolConfig,
} from "../evaluation-utils";
import type {
  AttachmentDraft,
  EvaluationFormState,
  EvaluationRecord,
  EvaluationTargetOption,
} from "../evaluation-types";

interface UseEvaluationEditorArgs {
  targets: EvaluationTargetOption[];
  refetchEvaluations: () => Promise<unknown>;
  setActionError: (message: string | null) => void;
}

/** Form state and CRUD/attachment actions for the evaluation editor. */
export function useEvaluationEditor({
  targets,
  refetchEvaluations,
  setActionError,
}: UseEvaluationEditorArgs) {
  const [createEvaluation, { loading: creating }] = useMutation(
    CREATE_EVALUATION,
    { refetchQueries: [EVALUATIONS, EVALUATION_STATS] },
  );
  const [updateEvaluation, { loading: updating }] = useMutation(
    UPDATE_EVALUATION,
    { refetchQueries: [EVALUATIONS, EVALUATION_STATS] },
  );
  const [deleteEvaluation] = useMutation(DELETE_EVALUATION, {
    refetchQueries: [EVALUATIONS, EVALUATION_STATS],
  });
  const [createAttachment] = useMutation(CREATE_EVALUATION_ATTACHMENT);
  const [deleteAttachment] = useMutation(DELETE_EVALUATION_ATTACHMENT);

  const [form, setForm] = useState<EvaluationFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [attachmentBusy, setAttachmentBusy] = useState(false);

  const targetsForKind = targets.filter(
    (target) => target.targetKind === form.targetKind,
  );
  const selectedTarget = targetsForKind.find(
    (target) => target.key === form.targetKey,
  );

  function update<K extends keyof EvaluationFormState>(
    key: K,
    value: EvaluationFormState[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function startCreate() {
    setForm({ ...EMPTY_FORM });
    setFormError(null);
    setActionError(null);
  }

  function startEdit(evaluation: EvaluationRecord) {
    setForm(formFromEvaluation(evaluation));
    setFormError(null);
    setActionError(null);
  }

  function cancelEdit() {
    setForm({ ...EMPTY_FORM });
  }

  async function save() {
    setFormError(null);
    setActionError(null);
    if (!form.name.trim()) return setFormError("Name is required.");
    if (!form.targetKey) return setFormError("Choose an existing target.");
    const expected = buildExpected(form);
    if (expectedIsEmpty(expected)) {
      return setFormError(
        "Add at least one expected result so the judge has something to verify.",
      );
    }
    const parsedConfig = parseToolConfig(form.toolConfig);
    if (!parsedConfig.ok) {
      return setFormError(
        `Tool config is not valid JSON: ${parsedConfig.error}`,
      );
    }

    const variables = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      targetKind: form.targetKind,
      targetKey: form.targetKey,
      targetName: selectedTarget?.name ?? null,
      targetVersion:
        form.targetKind === "flow" ? numberOrNull(form.targetVersion) : null,
      state: form.state,
      toolConfig: parsedConfig.value,
      fileIds: form.fileIds,
      todos: form.todos
        .filter((todo) => todo.name.trim())
        .map((todo) => ({
          name: todo.name.trim(),
          description: todo.description.trim(),
          done: todo.done,
          doByDate: todo.doByDate.trim() || null,
        })),
      expected,
      generationModel: form.generationModel.trim() || null,
      decisionModel: form.decisionModel.trim() || null,
      judgeModel: form.judgeModel.trim() || null,
      passThreshold: numberOrNull(form.passThreshold) ?? 0.5,
    };

    try {
      let evaluationId = form.id ?? null;
      if (form.id) {
        await updateEvaluation({ variables: { ...variables, id: form.id } });
      } else {
        const created = await createEvaluation({ variables });
        evaluationId = created.data?.createEvaluation?.id ?? null;
      }

      if (evaluationId != null) {
        if (form.id == null) {
          // Keep the id so a failed attachment can be retried as an edit
          // instead of creating a duplicate evaluation.
          setForm((current) => ({ ...current, id: evaluationId }));
        }
        for (const attachment of form.attachments) {
          if (attachment.id != null || attachment.content == null) continue;
          const createdResult = await createAttachment({
            variables: {
              evaluationId,
              name: attachment.name,
              content: attachment.content,
              contentType: attachment.contentType,
            },
          });
          const created = createdResult.data?.createEvaluationAttachment;
          setForm((current) => ({
            ...current,
            attachments: current.attachments.map((item) =>
              item === attachment
                ? {
                    id: created?.id ?? undefined,
                    name: created?.name ?? attachment.name,
                    contentType: created?.contentType ?? attachment.contentType,
                    size: created?.size ?? attachment.size,
                  }
                : item,
            ),
          }));
        }
      }

      await refetchEvaluations();
      setForm({ ...EMPTY_FORM });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  async function remove(id: number) {
    setActionError(null);
    try {
      await deleteEvaluation({ variables: { id } });
      if (form.id === id) setForm({ ...EMPTY_FORM });
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  async function addFiles(selected: File[]) {
    if (selected.length === 0) return;
    setAttachmentBusy(true);
    setActionError(null);
    try {
      for (const file of selected) {
        if (file.size > MAX_EVALUATION_FILE_BYTES) {
          throw new Error(
            `"${file.name}" is larger than ${formatBytes(MAX_EVALUATION_FILE_BYTES)}.`,
          );
        }
        const content = await file.text();
        if (content.includes("\u0000")) {
          throw new Error(`"${file.name}" is not a text file.`);
        }
        const contentType = file.type || "text/plain";

        if (form.id != null) {
          const result = await createAttachment({
            variables: {
              evaluationId: form.id,
              name: file.name,
              content,
              contentType,
            },
          });
          const created = result.data?.createEvaluationAttachment;
          if (!created?.name) {
            throw new Error("The server returned an incomplete attachment.");
          }
          setForm((current) => ({
            ...current,
            attachments: [
              ...current.attachments,
              {
                id: created.id ?? undefined,
                name: created.name ?? file.name,
                contentType: created.contentType ?? contentType,
                size: created.size ?? file.size,
              },
            ],
          }));
        } else {
          setForm((current) => ({
            ...current,
            attachments: [
              ...current.attachments,
              {
                name: file.name,
                contentType,
                size: file.size,
                content,
              },
            ],
          }));
        }
      }

      if (form.id != null) await refetchEvaluations();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    } finally {
      setAttachmentBusy(false);
    }
  }

  async function removeAttachment(attachment: AttachmentDraft) {
    setActionError(null);
    if (attachment.id == null) {
      setForm((current) => ({
        ...current,
        attachments: current.attachments.filter((item) => item !== attachment),
      }));
      return;
    }

    try {
      await deleteAttachment({ variables: { id: attachment.id } });
      setForm((current) => ({
        ...current,
        attachments: current.attachments.filter(
          (item) => item.id !== attachment.id,
        ),
      }));
      await refetchEvaluations();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
    }
  }

  return {
    form,
    formError,
    attachmentBusy,
    targetsForKind,
    selectedTarget,
    creating,
    updating,
    update,
    startCreate,
    startEdit,
    cancelEdit,
    save,
    remove,
    addFiles,
    removeAttachment,
  };
}
