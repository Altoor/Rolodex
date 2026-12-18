import type { FileEntryRow } from "@repo/tools/tools/file/services/entry";
import { builder } from "../builder";
import { viewerRootFolderId } from "./viewer-root";

export const FileEntryKind = builder.enumType("FileEntryKind", {
  values: ["file", "folder"],
});

export const FileType = builder.enumType("FileType", {
  values: ["image", "text", "plaintext", "audio", "video", "other"],
});

export const FileEntry = builder.drizzleObject("fileEntries", {
  name: "FileEntry",
  fields: (t) => ({
    id: t.exposeInt("id"),
    parentId: t.exposeInt("parentId", { nullable: true }),
    kind: t.field({
      type: FileEntryKind,
      resolve: (parent) => parent.kind,
    }),
    name: t.exposeString("name"),
    description: t.exposeString("description"),
    ownerId: t.exposeInt("ownerId", { nullable: true }),
    private: t.field({
      type: "Boolean",
      resolve: (parent) => parent.isPrivate,
    }),
    readOnly: t.field({
      type: "Boolean",
      description:
        "True when this entry is locked; only its owner may modify it.",
      resolve: (parent) => parent.isReadOnly,
    }),
    root: t.field({
      type: "Boolean",
      description:
        "True when this folder is the signed-in user's personal search root.",
      resolve: async (parent, _args, ctx) =>
        (await viewerRootFolderId(ctx)) === parent.id,
    }),
    path: t.field({
      type: "String",
      resolve: (parent) => parent.relativePath,
    }),
    fileType: t.field({
      type: FileType,
      nullable: true,
      resolve: (parent) => parent.fileType,
    }),
    mimeType: t.exposeString("mimeType", { nullable: true }),
    size: t.exposeInt("size", { nullable: true }),
    contentHash: t.exposeString("contentHash", { nullable: true }),
    lastEditedAt: t.field({
      type: "DateTime",
      resolve: (parent) => parent.lastEditedAt,
    }),
    filesystemModifiedAt: t.field({
      type: "DateTime",
      nullable: true,
      resolve: (parent) => parent.filesystemModifiedAt,
    }),
    createdAt: t.field({
      type: "DateTime",
      resolve: (parent) => parent.createdAt,
    }),
    updatedAt: t.field({
      type: "DateTime",
      resolve: (parent) => parent.updatedAt,
    }),
    deletedAt: t.field({
      type: "DateTime",
      nullable: true,
      resolve: (parent) => parent.deletedAt,
    }),
  }),
});

export interface MoveFileFailurePayload {
  id: number;
  path: string;
  message: string;
}

export const MoveFileFailure = builder
  .objectRef<MoveFileFailurePayload>("MoveFileFailure")
  .implement({
    fields: (t) => ({
      id: t.exposeInt("id"),
      path: t.exposeString("path"),
      message: t.exposeString("message"),
    }),
  });

export interface MoveFileEntriesPayload {
  destination: FileEntryRow | null;
  moved: FileEntryRow[];
  unchanged: FileEntryRow[];
  failed: MoveFileFailurePayload[];
}

export const MoveFileEntriesResult = builder
  .objectRef<MoveFileEntriesPayload>("MoveFileEntriesResult")
  .implement({
    fields: (t) => ({
      destination: t.field({
        type: FileEntry,
        nullable: true,
        resolve: (parent) => parent.destination,
      }),
      moved: t.field({
        type: [FileEntry],
        resolve: (parent) => parent.moved,
      }),
      unchanged: t.field({
        type: [FileEntry],
        resolve: (parent) => parent.unchanged,
      }),
      failed: t.field({
        type: [MoveFileFailure],
        resolve: (parent) => parent.failed,
      }),
    }),
  });

export interface FileViewTokenPayload {
  url: string;
  expiresAt: Date;
}

export const FileViewToken = builder
  .objectRef<FileViewTokenPayload>("FileViewToken")
  .implement({
    fields: (t) => ({
      url: t.exposeString("url"),
      expiresAt: t.field({
        type: "DateTime",
        resolve: (parent) => parent.expiresAt,
      }),
    }),
  });
