import { readNumber, readString } from "../../../utils";
import { ToolInputError } from "../../../model";
import {
  getUserById,
  resolveUserRefFromDatabase,
  type UserDirectoryEntry,
} from "../../user/services/user-directory";

/**
 * Reads an explicit assignee from `actorId` or `actorName`. Returns undefined
 * when neither is supplied so callers can decide whether to keep an existing
 * actor or default to the caller.
 */
export async function resolveOptionalActor(
  input: Record<string, unknown>,
): Promise<UserDirectoryEntry | undefined> {
  const actorId = readNumber(input, "actorId");
  const actorName = readString(input, "actorName");

  if (actorId !== undefined && actorName !== undefined) {
    throw new ToolInputError(
      '"actorId" and "actorName" cannot be used together; choose one',
    );
  }

  if (actorId !== undefined) {
    return resolveUserRefFromDatabase(actorId);
  }

  if (actorName !== undefined) {
    return resolveUserRefFromDatabase(actorName);
  }

  return undefined;
}

/**
 * Resolves the actor for a new todo, defaulting to the caller. Never falls back
 * to the caller after an explicit but invalid assignee.
 */
export async function resolveTodoActor(
  input: Record<string, unknown>,
  callerId: number,
): Promise<UserDirectoryEntry> {
  const explicit = await resolveOptionalActor(input);
  if (explicit) return explicit;

  const caller = await getUserById(callerId);
  if (!caller) {
    throw new ToolInputError(`current user ${callerId} does not exist`);
  }

  return caller;
}
