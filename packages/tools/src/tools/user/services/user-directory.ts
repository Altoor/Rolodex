import { asc, eq } from "drizzle-orm";
import { db, users } from "@repo/db";
import { ToolInputError } from "../../../model";

/** The only fields a model is ever shown or allowed to assign by. */
export interface UserDirectoryEntry {
  id: number;
  name: string;
}

export interface UserDirectory {
  /** Entries to show, sorted by name (case-insensitive) then id. */
  users: UserDirectoryEntry[];
  /** The caller, even when truncation left them out of `users`. */
  caller: UserDirectoryEntry;
  /** True when more accounts exist than `users` contains. */
  truncated: boolean;
}

/**
 * Directory entries shown to a model. Kept deliberately small so a prompt
 * block stays predictable in token size; resolution for assignment uses the
 * full account list instead.
 */
export const USER_DIRECTORY_LIMIT = 100;

function sortUsers(
  entries: readonly UserDirectoryEntry[],
): UserDirectoryEntry[] {
  return [...entries].sort((left, right) => {
    const byName = left.name.localeCompare(right.name, "en", {
      sensitivity: "base",
    });
    return byName !== 0 ? byName : left.id - right.id;
  });
}

const userColumns = { id: users.id, name: users.name };

/** Loads one account, or null when the id does not exist. Never returns email. */
export async function getUserById(
  id: number,
): Promise<UserDirectoryEntry | null> {
  const [user] = await db
    .select(userColumns)
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  return user ?? null;
}

/**
 * Loads the sorted directory for a prompt. Only the first
 * {@link USER_DIRECTORY_LIMIT} accounts are shown; the caller is always
 * resolved separately so their identity survives truncation.
 */
export async function loadUserDirectory(
  callerId: number,
  limit: number = USER_DIRECTORY_LIMIT,
): Promise<UserDirectory> {
  const rows = await db
    .select(userColumns)
    .from(users)
    .orderBy(asc(users.name), asc(users.id))
    .limit(limit + 1);

  const truncated = rows.length > limit;
  const shown = sortUsers(rows.slice(0, limit));
  const caller =
    shown.find((user) => user.id === callerId) ?? (await getUserById(callerId));

  if (!caller) {
    throw new ToolInputError(`current user ${callerId} does not exist`);
  }

  return { users: shown, caller, truncated };
}

/**
 * Loads every account once, for resolving an assignee by id or name. Prompt
 * context is bounded, but assignment must not silently miss a valid account.
 */
export async function listUserDirectoryUsers(): Promise<UserDirectoryEntry[]> {
  const rows = await db
    .select(userColumns)
    .from(users)
    .orderBy(asc(users.name), asc(users.id));

  return sortUsers(rows);
}

/** Resolves a display name, case-insensitively and with surrounding space ignored. */
export function resolveUserByName(
  name: string,
  directory: readonly UserDirectoryEntry[],
): UserDirectoryEntry {
  const query = name.trim();
  if (!query) {
    throw new ToolInputError('"actorName" cannot be empty');
  }

  const matches = directory.filter(
    (user) => user.name.trim().toLowerCase() === query.toLowerCase(),
  );

  if (matches.length === 0) {
    throw new ToolInputError(
      `no user named ${JSON.stringify(query)}; use "actorId" or a name from the user directory`,
    );
  }

  if (matches.length > 1) {
    const ids = matches.map((user) => user.id).join(", ");
    throw new ToolInputError(
      `multiple users are named ${JSON.stringify(query)} (ids ${ids}); use "actorId" to choose one`,
    );
  }

  return matches[0]!;
}

/**
 * Resolves an assignee reference. Numbers (and numeric strings) are treated as
 * account ids; everything else is a display name resolved case-insensitively.
 */
export function resolveUserRef(
  ref: number | string,
  directory: readonly UserDirectoryEntry[],
): UserDirectoryEntry {
  if (typeof ref === "number") {
    if (!Number.isInteger(ref)) {
      throw new ToolInputError('"actorId" must be an integer');
    }
    return resolveUserId(ref, directory);
  }

  const trimmed = ref.trim();
  if (!trimmed) {
    throw new ToolInputError('"actorId" cannot be empty');
  }

  if (/^\d+$/.test(trimmed)) {
    return resolveUserId(Number(trimmed), directory);
  }

  return resolveUserByName(trimmed, directory);
}

function resolveUserId(
  id: number,
  directory: readonly UserDirectoryEntry[],
): UserDirectoryEntry {
  const match = directory.find((user) => user.id === id);
  if (!match) {
    throw new ToolInputError(`user id ${id} does not reference a user`);
  }
  return match;
}

/** Resolves an assignee reference against every account in the database. */
export async function resolveUserRefFromDatabase(
  ref: number | string,
): Promise<UserDirectoryEntry> {
  const directory = await listUserDirectoryUsers();
  return resolveUserRef(ref, directory);
}
