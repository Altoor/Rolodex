/**
 * Admin-role invariants. Kept pure so the last-admin rule can be unit tested
 * without a database.
 */
export interface AdminChangeInput {
  /** Number of admins that exist before the change. */
  adminCount: number;
  /** Whether the target account is currently an admin. */
  targetIsAdmin: boolean;
  /** The requested state. */
  nextIsAdmin: boolean;
}

/**
 * An installation must always keep at least one admin, otherwise nobody can
 * reach the admin page or installation settings again.
 */
export function canChangeAdminStatus(input: AdminChangeInput): boolean {
  if (!input.targetIsAdmin || input.nextIsAdmin) return true;
  return input.adminCount > 1;
}
