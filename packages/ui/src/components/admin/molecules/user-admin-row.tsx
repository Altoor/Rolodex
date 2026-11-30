"use client";

import { Button } from "#components/ui/button";
import { Spinner } from "#components/ui/spinner";
import { AdminRoleBadge } from "../atoms/admin-role-badge";

export interface AdminUserItem {
  id: number;
  name: string;
  email: string;
  isAdmin: boolean;
}

interface UserAdminRowProps {
  user: AdminUserItem;
  isCurrentUser: boolean;
  pending: boolean;
  disabled?: boolean;
  onToggle: (user: AdminUserItem) => void;
}

export function UserAdminRow({
  user,
  isCurrentUser,
  pending,
  disabled,
  onToggle,
}: UserAdminRowProps) {
  // Only another administrator may remove someone's admin status, including
  // when the target is the signed-in administrator.
  const selfDemotionBlocked = isCurrentUser && user.isAdmin;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <AdminRoleBadge isAdmin={user.isAdmin} />
          {isCurrentUser ? (
            <span className="text-xs text-muted-foreground">You</span>
          ) : null}
        </div>
        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
      </div>

      <Button
        variant={user.isAdmin ? "outline" : "default"}
        size="sm"
        disabled={pending || disabled || selfDemotionBlocked}
        title={
          selfDemotionBlocked
            ? "Only another administrator can remove your admin status."
            : undefined
        }
        onClick={() => onToggle(user)}
      >
        {pending ? <Spinner /> : null}
        {user.isAdmin ? "Remove admin" : "Make admin"}
      </Button>
    </div>
  );
}
