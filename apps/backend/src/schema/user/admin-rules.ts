/**
 * Admin-role invariants. Kept pure so the rules can be unit tested without a
 * database.
 */
export interface AdminChangeInput {
  /** Number of admins that exist before the change. */
  adminCount: number;
  /** Whether the target account is currently an admin. */
  targetIsAdmin: boolean;
  /** The requested state. */
  nextIsAdmin: boolean;
  /** True when the administrator making the change is the target account. */
  isSelf: boolean;
}

/**
 * An installation must always keep at least one admin, otherwise nobody can
 * reach the admin page or installation settings again. An administrator also
 * cannot revoke their own role: only another administrator may do that.
 */
export function canChangeAdminStatus(input: AdminChangeInput): boolean {
  if (!input.targetIsAdmin || input.nextIsAdmin) return true;

  if (input.isSelf) return false;
  return input.adminCount > 1;
}
