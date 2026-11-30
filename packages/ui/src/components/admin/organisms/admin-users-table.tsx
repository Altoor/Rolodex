"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "#components/ui/card";
import { ErrorState } from "#components/feedback/error-state";
import { EmptyState } from "#components/feedback/empty-state";
import { UserAdminRow, type AdminUserItem } from "../molecules/user-admin-row";

interface AdminUsersTableProps {
  users: AdminUserItem[];
  currentUserId: number | null;
  pendingId: number | null;
  error?: unknown;
  onToggle: (user: AdminUserItem) => void;
}

export function AdminUsersTable({
  users,
  currentUserId,
  pendingId,
  error,
  onToggle,
}: AdminUsersTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Accounts</CardTitle>
        <CardDescription>
          Promote or demote administrators. You cannot remove your own admin
          status; another administrator must do it. At least one administrator
          must remain, and only administrators can change installation settings.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {error ? (
          <ErrorState title="Could not change the role" error={error} />
        ) : null}

        {users.length === 0 ? (
          <EmptyState
            title="No accounts yet"
            description="Sign up to create the first account."
          />
        ) : (
          users.map((user) => (
            <UserAdminRow
              key={user.id}
              user={user}
              isCurrentUser={user.id === currentUserId}
              pending={pendingId === user.id}
              onToggle={onToggle}
            />
          ))
        )}
      </CardContent>
    </Card>
  );
}
