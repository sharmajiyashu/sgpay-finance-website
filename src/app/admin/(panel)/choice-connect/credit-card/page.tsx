"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { adminChoiceConnectApi } from "@/sg-admin/lib/services/choiceConnectService";

export default function AdminChoiceCardApplyPage() {
  return (
    <ChoiceConnectWorkspace
      mode="admin"
      productMode="credit-card"
      initialTab="apply"
      api={adminChoiceConnectApi}
    />
  );
}
