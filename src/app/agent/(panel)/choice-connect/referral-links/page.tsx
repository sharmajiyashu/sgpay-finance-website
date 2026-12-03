"use client";

import { ChoiceConnectWorkspace } from "@/components/choice-connect/ChoiceConnectWorkspace";
import { agentChoiceConnectApi } from "@/sg-agent/lib/services/choiceConnectService";

export default function AgentChoiceConnectReferralLinksPage() {
  return (
    <ChoiceConnectWorkspace
      mode="agent"
      productMode="credit-card"
      initialTab="referral-links"
      api={agentChoiceConnectApi}
    />
  );
}
