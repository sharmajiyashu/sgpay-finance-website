"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { agentChoiceConnectApi } from "@/sg-agent/lib/services/choiceConnectService";
import { getAgentCommissionRates } from "@/sg-agent/lib/services/commissionService";

export default function AgentLoansApplyPage() {
  return (
    <ChoiceConnectWorkspace
      mode="agent"
      productMode="loans"
      initialTab="apply"
      api={agentChoiceConnectApi}
      getRates={getAgentCommissionRates}
    />
  );
}
