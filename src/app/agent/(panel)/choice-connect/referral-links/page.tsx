"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { agentChoiceConnectApi } from "@/sg-agent/lib/services/choiceConnectService";
import { getAgentCommissionRates } from "@/sg-agent/lib/services/commissionService";

export default function AgentChoiceConnectReferralLinksPage() {
  return (
    <ChoiceConnectWorkspace
      mode="agent"
      productMode="credit-card"
      initialTab="referral-links"
      api={agentChoiceConnectApi}
      getRates={getAgentCommissionRates}
    />
  );
}
