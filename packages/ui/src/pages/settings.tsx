"use client";

import { AuthGate } from "../components/auth/auth-gate";
import { useAuth } from "../components/auth/auth-provider";
import { AppSettingsContainer } from "#components/settings/containers/app-settings-container";
import { EmptyState } from "#components/feedback/empty-state";
import { PageContainer } from "#components/layout/page-container";
import { PageHeader } from "#components/layout/page-header";

export default function SettingsPage() {
  return (
    <AuthGate>
      <SettingsPageContent />
    </AuthGate>
  );
}

function SettingsPageContent() {
  const { user } = useAuth();

  return (
    <PageContainer>
      <PageHeader
        title="Settings"
        description="Configure the Ollama and Whisper services and the default models used by every account."
      />

      {user?.isAdmin ? (
        <AppSettingsContainer />
      ) : (
        <EmptyState
          title="Administrator access required"
          description="Only administrators can change installation-wide settings. Your personal model overrides live on the account page."
          actionHref="/user"
          actionLabel="Go to account"
        />
      )}
    </PageContainer>
  );
}
