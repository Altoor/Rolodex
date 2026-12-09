"use client";
import { AuthGate } from "../components/auth/auth-gate";
import DecisionBuilder from "#components/decision/decisionBuilder";
import { DecisionPicker } from "#components/picker/decisionPicker";
import { PageContainer } from "#components/layout/page-container";
import { PageHeader } from "#components/layout/page-header";
import { useState } from "react";

export default function DecisionPage() {
  return (
    <AuthGate>
      <DecisionPageContent />
    </AuthGate>
  );
}

function DecisionPageContent() {
  const [selectedDecisionId, setSelectedDecisionId] = useState<
    number | undefined
  >();

  return (
    <PageContainer>
      <PageHeader
        title="Decisions"
        description="Build and test the decisions used by your tasks."
      />
      <div className="flex flex-col gap-4 lg:flex-row">
        <div className="flex w-full flex-col gap-2 lg:max-w-sm">
          <DecisionPicker
            selectedDecisionId={selectedDecisionId}
            onSelect={setSelectedDecisionId}
          />
          <p className="text-sm text-muted-foreground">
            Pick an existing decision to edit, or create a new one from the
            picker.
          </p>
        </div>
        <div className="flex w-full flex-col">
          <DecisionBuilder
            selectedDecisionId={selectedDecisionId}
            onCreated={setSelectedDecisionId}
          />
        </div>
      </div>
    </PageContainer>
  );
}
