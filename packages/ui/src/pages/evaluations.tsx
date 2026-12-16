"use client";

import { AuthGate } from "../components/auth/auth-gate";
import { EvaluationsContainer } from "#components/evaluations/containers/evaluations-container";

export default function EvaluationsPage() {
  return (
    <AuthGate>
      <EvaluationsContainer />
    </AuthGate>
  );
}
