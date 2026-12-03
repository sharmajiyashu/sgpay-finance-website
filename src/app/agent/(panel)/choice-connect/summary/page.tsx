"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { agentChoiceConnectApi } from "@/sg-agent/lib/services/choiceConnectService";

export default function AgentChoiceConnectSummaryPage() {
  return (
    <ChoiceConnectWorkspace
      mode="agent"
      productMode="credit-card"
      initialTab="summary"
      api={agentChoiceConnectApi}
    />
  );
}
