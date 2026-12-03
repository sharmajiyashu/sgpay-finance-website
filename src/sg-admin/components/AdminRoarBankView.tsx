"use client";

import { RoarBankEnquiryWorkspace, type RoarTabId } from "@/components/roar/RoarBankEnquiryWorkspace";
import { RoarReferralTreePanel } from "@/sg-admin/components/RoarReferralTreePanel";
import { ROAR_CREDIT_CARD } from "@/lib/config/creditCards";
import { getCommissionRates } from "@/sg-admin/lib/services/commissionService";
import { createAdminRoarEnquiry } from "@/sg-admin/lib/services/enquiryService";
import { getRoarReferralLink } from "@/sg-admin/lib/services/roarReferralService";

export function AdminRoarBankView({ initialTab = "list" }: { initialTab?: RoarTabId }) {
  return (
    <RoarBankEnquiryWorkspace
      title="Roar Bank"
      subtitle="Roar Credit Card enquiries, referral links, and staff referral tree"
      getLink={getRoarReferralLink}
      queryScope="admin"
      createEnquiry={createAdminRoarEnquiry}
      invalidateKeys={[["admin-enquiries"], ["enquiries"]]}
      listPanel={{
        queryKeyPrefix: "admin-enquiries",
        categoryId: "finance",
        serviceSlug: ROAR_CREDIT_CARD.id,
      }}
      getRates={() => getCommissionRates()}
      treePanel={<RoarReferralTreePanel />}
      initialTab={initialTab}
    />
  );
}
