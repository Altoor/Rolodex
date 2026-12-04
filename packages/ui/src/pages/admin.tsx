"use client";

import { AuthGate } from "../components/auth/auth-gate";
import { useAuth } from "../components/auth/auth-provider";
import { AdminUsersContainer } from "#components/admin/containers/admin-users-container";
import { AdminStandardFlowsContainer } from "#components/admin/containers/admin-standard-flows-container";
import { EmptyState } from "#components/feedback/empty-state";
import { PageContainer } from "#components/layout/page-container";
import { PageHeader } from "#components/layout/page-header";

export default function AdminPage() {
  return (
    <AuthGate>
      <AdminPageContent />
    </AuthGate>
  );
}

function AdminPageContent() {
  const { user } = useAuth();

  return (
    <PageContainer>
      <PageHeader
        title="Admin"
        description="Manage installation administrators and access to installation-wide settings."
      />

      {user?.isAdmin ? (
        <div className="flex flex-col gap-6">
          <AdminUsersContainer />
          <AdminStandardFlowsContainer />
        </div>
      ) : (
        <EmptyState
          title="Administrator access required"
          description="Only administrators can manage accounts."
          actionHref="/user"
          actionLabel="Go to account"
        />
      )}
    </PageContainer>
  );
}
