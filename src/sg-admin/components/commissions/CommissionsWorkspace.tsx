"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  IconClock,
  IconCoin,
  IconCreditCard,
  IconProgress,
} from "@tabler/icons-react";
import { ADMIN_API_PATHS } from "@/lib/config/env";
import {
  getCommissionTransactions,
  getCommissionWallet,
  getCommissionWithdrawals,
  requestCommissionWithdrawal,
} from "@/sg-admin/lib/services/commissionService";
import { useSidebarCounts } from "@/sg-admin/lib/services/sidebarCountsService";
import { CommissionWalletPanel } from "@/components/commissions/CommissionWalletPanel";
import { PanelTabs, type PanelTabItem } from "@/components/ui/PanelTabs";
import { CommissionRulesPanel } from "@/sg-admin/components/commissions/CommissionRulesPanel";
import { CommissionLedgerPanel } from "@/sg-admin/components/commissions/CommissionLedgerPanel";
import { CommissionWithdrawalsPanel } from "@/sg-admin/components/commissions/CommissionWithdrawalsPanel";

export type CommissionsTab = "rules" | "ledger" | "wallet" | "withdrawals";

const VALID_TABS: readonly CommissionsTab[] = [
  "rules",
  "ledger",
  "wallet",
  "withdrawals",
];

function resolveTab(
  param: string | null,
  initialTab: CommissionsTab
): CommissionsTab {
  if (param && (VALID_TABS as readonly string[]).includes(param)) {
    return param as CommissionsTab;
  }
  return initialTab;
}

export function CommissionsWorkspace({
  initialTab = "rules",
}: {
  initialTab?: CommissionsTab;
}) {
  return (
    <Suspense
      fallback={
        <p className="text-sm text-muted-foreground">Loading commissions...</p>
      }
    >
      <CommissionsWorkspaceInner initialTab={initialTab} />
    </Suspense>
  );
}

function CommissionsWorkspaceInner({
  initialTab,
}: {
  initialTab: CommissionsTab;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const { data: counts } = useSidebarCounts();

  const [activeTab, setActiveTab] = useState<CommissionsTab>(() =>
    resolveTab(tabParam, initialTab)
  );

  useEffect(() => {
    queueMicrotask(() => setActiveTab(resolveTab(tabParam, initialTab)));
  }, [tabParam, initialTab]);

  const handleTabChange = (nextTab: CommissionsTab) => {
    setActiveTab(nextTab);
    router.replace(`/admin/commissions?tab=${nextTab}`, { scroll: false });
  };

  const tabs: PanelTabItem<CommissionsTab>[] = [
    { id: "rules", label: "Rules", icon: IconCoin },
    { id: "ledger", label: "Ledger", icon: IconProgress },
    { id: "wallet", label: "My Wallet", icon: IconCreditCard },
    {
      id: "withdrawals",
      label: "Withdrawals",
      icon: IconClock,
      badgeCount: counts?.pendingWithdrawals,
    },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Commissions</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage commission rules, cascade ledger, wallet balance, and withdrawal requests
        </p>
      </div>

      <PanelTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={handleTabChange}
        ariaLabel="Commission sections"
      />

      {activeTab === "rules" && <CommissionRulesPanel />}
      {activeTab === "ledger" && <CommissionLedgerPanel />}
      {activeTab === "wallet" && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Your approved commission balance, withdrawals, and transaction history
          </p>
          <CommissionWalletPanel
            queryScope="admin"
            api={{
              getWallet: getCommissionWallet,
              requestWithdrawal: requestCommissionWithdrawal,
              getTransactions: (page) =>
                getCommissionTransactions(
                  `${ADMIN_API_PATHS.commissionTransactions}?page=${page}&limit=20`
                ),
              getMyWithdrawals: (page) =>
                getCommissionWithdrawals(
                  `${ADMIN_API_PATHS.commissionWithdrawals}?page=${page}&limit=20&userId=me`
                ),
            }}
          />
        </div>
      )}
      {activeTab === "withdrawals" && <CommissionWithdrawalsPanel />}
    </div>
  );
}
