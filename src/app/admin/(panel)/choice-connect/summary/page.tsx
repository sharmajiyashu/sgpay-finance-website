"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { adminChoiceConnectApi } from "@/sg-admin/lib/services/choiceConnectService";

export default function AdminChoiceConnectSummaryPage() {
  return (
    <ChoiceConnectWorkspace
      mode="admin"
      productMode="credit-card"
      initialTab="summary"
      api={adminChoiceConnectApi}
    />
  );
}
