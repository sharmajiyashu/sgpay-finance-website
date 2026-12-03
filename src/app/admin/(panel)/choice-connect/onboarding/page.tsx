"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { adminChoiceConnectApi } from "@/sg-admin/lib/services/choiceConnectService";
import { getCommissionRates } from "@/sg-admin/lib/services/commissionService";

export default function AdminChoiceConnectOnboardingPage() {
  return (
    <ChoiceConnectWorkspace
      mode="admin"
      productMode="credit-card"
      initialTab="onboarding"
      api={adminChoiceConnectApi}
      getRates={() => getCommissionRates()}
    />
  );
}
