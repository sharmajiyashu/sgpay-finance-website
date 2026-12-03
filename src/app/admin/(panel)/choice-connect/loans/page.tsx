"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { adminChoiceConnectApi } from "@/sg-admin/lib/services/choiceConnectService";

export default function AdminChoiceLoansApplyPage() {
  return (
    <ChoiceConnectWorkspace
      mode="admin"
      productMode="loans"
      initialTab="apply"
      api={adminChoiceConnectApi}
    />
  );
}
