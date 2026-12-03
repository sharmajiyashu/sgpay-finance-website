"use client";

import { RoarBankEnquiryWorkspace } from "@/components/roar/RoarBankEnquiryWorkspace";
import { RoarReferralTreePanel } from "@/sg-admin/components/RoarReferralTreePanel";
import { ROAR_CREDIT_CARD } from "@/lib/config/creditCards";
import { AGENT_API_PATHS } from "@/lib/config/env";
import { createAgentRoarEnquiry, getEnquiries } from "@/sg-agent/lib/services/enquiryService";
import { getRoarReferralLink, getRoarReferralTree } from "@/sg-agent/lib/services/roarReferralService";

export default function AgentRoarBankEnquiryPage() {
  return (
    <RoarBankEnquiryWorkspace
      title="Roar Bank"
      subtitle="Roar Credit Card enquiries, create lead, and your referral link"
      getLink={getRoarReferralLink}
      queryScope="agent"
      createEnquiry={createAgentRoarEnquiry}
      invalidateKeys={[
        ["agent-roar-enquiries"],
        ["agent-roar-stats"],
        ["agent-roar-referral-tree"],
      ]}
      listPanel={{
        queryKeyPrefix: "agent-roar-enquiries",
        readOnly: true,
        categoryId: "finance",
        serviceSlug: ROAR_CREDIT_CARD.id,
        api: {
          listPath: AGENT_API_PATHS.enquiries,
          getEnquiries,
        },
      }}
      treePanel={
        <RoarReferralTreePanel
          getTree={getRoarReferralTree}
          queryKey={["agent-roar-referral-tree"]}
          linkMembers={false}
        />
      }
    />
  );
}
