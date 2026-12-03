"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { agentChoiceConnectApi } from "@/sg-agent/lib/services/choiceConnectService";
import { getAgentCommissionRates } from "@/sg-agent/lib/services/commissionService";

export default function AgentCreditCardApplyPage() {
  return (
    <ChoiceConnectWorkspace
      mode="agent"
      productMode="credit-card"
      initialTab="apply"
      api={agentChoiceConnectApi}
      getRates={getAgentCommissionRates}
    />
  );
}
