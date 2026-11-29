"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import {
  ADMIN_USERS,
  SET_USER_ADMIN,
} from "@repo/queries/user/admin-queries";
import { ME } from "@repo/queries/user/users-queries";
import { useAuth } from "#components/auth/auth-provider";
import { ErrorState } from "#components/feedback/error-state";
import { LoadingState } from "#components/feedback/loading-state";
import { AdminUsersTable } from "../organisms/admin-users-table";
import type { AdminUserItem } from "../molecules/user-admin-row";

export function AdminUsersContainer() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useQuery(ADMIN_USERS, {
    fetchPolicy: "cache-and-network",
  });
  const [setUserAdmin] = useMutation(SET_USER_ADMIN, {
    refetchQueries: [ADMIN_USERS, ME],
  });
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<unknown>(null);

  const toggle = async (target: AdminUserItem) => {
    setPendingId(target.id);
    setActionError(null);

    try {
      const { error: mutationError } = await setUserAdmin({
        variables: { id: target.id, isAdmin: !target.isAdmin },
      });
      if (mutationError) setActionError(mutationError);
    } catch (err) {
      setActionError(err);
    } finally {
      setPendingId(null);
    }
  };

  if (loading && !data) return <LoadingState label="Loading accounts…" />;

  if (error) {
    return (
      <ErrorState
        title="Could not load accounts"
        error={error}
        onRetry={() => void refetch()}
      />
    );
  }

  const users = (data?.adminUsers ?? []).flatMap<AdminUserItem>((account) => {
    if (
      account.id === null ||
      account.name === null ||
      account.email === null ||
      account.isAdmin === null
    ) {
      return [];
    }

    return [
      {
        id: account.id,
        name: account.name,
        email: account.email,
        isAdmin: account.isAdmin,
      },
    ];
  });

  return (
    <AdminUsersTable
      users={users}
      currentUserId={user?.id ?? null}
      pendingId={pendingId}
      error={actionError}
      onToggle={(target) => void toggle(target)}
    />
  );
}
