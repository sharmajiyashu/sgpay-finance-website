"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { agentChoiceConnectApi } from "@/sg-agent/lib/services/choiceConnectService";

export default function AgentCreditCardApplyPage() {
  return (
    <ChoiceConnectWorkspace
      mode="agent"
      productMode="credit-card"
      initialTab="apply"
      api={agentChoiceConnectApi}
    />
  );
}
