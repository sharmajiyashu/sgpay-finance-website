"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  IconBuildingBank,
  IconCreditCard,
  IconExternalLink,
  IconLink,
  IconList,
  IconUserPlus,
} from "@tabler/icons-react";
import { ChoiceConnectApplyPanel, type ChoiceConnectApiClient } from "@/components/choice-connect/ChoiceConnectApplyPanel";
import { ChoiceConnectSummaryPanel, type ChoiceConnectSummaryApiClient } from "@/components/choice-connect/ChoiceConnectSummaryPanel";
import { ChoiceConnectReferralLinksPanel, type ChoiceConnectReferralApiClient } from "@/components/choice-connect/ChoiceConnectReferralLinksPanel";
import { ChoiceConnectOnboardPanel, type ChoiceConnectOnboardApiClient } from "@/components/choice-connect/ChoiceConnectOnboardPanel";
import { ChoiceConnectSsoLoginButton } from "@/components/choice-connect/ChoiceConnectSsoLoginButton";
import type { CommissionRatesResponse } from "@/sg-admin/lib/services/commissionService";
import type { ChoiceSsoPayload } from "@/lib/choiceConnect/types";
import { PanelTabs, type PanelTabItem } from "@/components/ui/PanelTabs";

export type ChoiceConnectTabId =
  | "apply"
  | "summary"
  | "referral-links"
  | "onboarding"
  | "sso";

export type ChoiceConnectWorkspaceApi = ChoiceConnectApiClient &
  ChoiceConnectSummaryApiClient &
  ChoiceConnectReferralApiClient & {
    getSsoPayload: () => Promise<ChoiceSsoPayload>;
    onboardAgent?: ChoiceConnectOnboardApiClient["onboardAgent"];
  };

function resolveTab(
  param: string | null,
  initialTab: ChoiceConnectTabId,
  allowedTabs: readonly ChoiceConnectTabId[]
): ChoiceConnectTabId {
  if (param && allowedTabs.includes(param as ChoiceConnectTabId)) {
    return param as ChoiceConnectTabId;
  }
  return allowedTabs.includes(initialTab) ? initialTab : "apply";
}

export function ChoiceConnectWorkspace(props: {
  mode: "admin" | "agent";
  productMode?: "credit-card" | "loans";
  initialTab?: ChoiceConnectTabId;
  api: ChoiceConnectWorkspaceApi;
  getRates?: () => Promise<CommissionRatesResponse>;
}) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading...</p>}>
      <ChoiceConnectWorkspaceInner {...props} />
    </Suspense>
  );
}

function ChoiceConnectWorkspaceInner({
  mode,
  productMode = "credit-card",
  initialTab = "apply",
  api,
  getRates,
}: {
  mode: "admin" | "agent";
  productMode?: "credit-card" | "loans";
  initialTab?: ChoiceConnectTabId;
  api: ChoiceConnectWorkspaceApi;
  getRates?: () => Promise<CommissionRatesResponse>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const isAdmin = mode === "admin";
  const isLoans = productMode === "loans";
  const canOnboard = isAdmin && !isLoans && typeof api.onboardAgent === "function";

  const tabs = useMemo<PanelTabItem<ChoiceConnectTabId>[]>(
    () => [
      {
        id: "apply",
        label: isLoans ? "Apply Loan" : "Apply Card",
        icon: isLoans ? IconBuildingBank : IconCreditCard,
      },
      { id: "summary", label: "Summary", icon: IconList },
      { id: "referral-links", label: "Referral Links", icon: IconLink },
      ...(canOnboard
        ? [
            { id: "onboarding" as const, label: "Onboarding", icon: IconUserPlus },
            { id: "sso" as const, label: "SSO Login", icon: IconExternalLink },
          ]
        : []),
    ],
    [isLoans, canOnboard]
  );

  const allowedIds = useMemo(() => tabs.map((t) => t.id), [tabs]);

  const [activeTab, setActiveTab] = useState<ChoiceConnectTabId>(() =>
    resolveTab(tabParam, initialTab, allowedIds)
  );

  useEffect(() => {
    queueMicrotask(() =>
      setActiveTab(resolveTab(tabParam, initialTab, allowedIds))
    );
  }, [tabParam, initialTab, allowedIds]);

  const basePath = isLoans
    ? `/${mode}/choice-connect/loans`
    : `/${mode}/choice-connect/credit-card`;

  const handleTabChange = (nextTab: ChoiceConnectTabId) => {
    setActiveTab(nextTab);
    const targetUrl =
      nextTab === "apply" ? basePath : `${basePath}?tab=${nextTab}`;
    if (pathname !== targetUrl) {
      router.replace(targetUrl, { scroll: false });
    }
  };

  const title = isLoans ? "Loans (Choice Connect)" : "Choice Connect";
  const subtitle = isLoans
    ? "Apply for customer loans, track applications, and share referral links."
    : isAdmin
      ? "Credit card applications, summary, referral links, onboarding, and SSO portal."
      : "Credit card applications, summary, and your personal referral links.";

  const queryScope = isLoans
    ? `${mode}-loan`
    : mode;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <PanelTabs
        tabs={tabs}
        activeTab={activeTab}
        onChange={handleTabChange}
        ariaLabel={`${title} sections`}
      />

      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        {activeTab === "apply" && (
          <ChoiceConnectApplyPanel
            hideTitle
            api={api}
            queryScope={queryScope}
            productType={isLoans ? "personal-loan" : "credit-card"}
            allowLoanProductSelect={isLoans}
            title={isLoans ? "Apply Loan" : "Apply Credit Card"}
            description={
              isLoans
                ? "Start a loan application on behalf of a customer via Choice Connect."
                : "Start a credit card application on behalf of a customer via Choice Connect."
            }
            getRates={getRates}
          />
        )}

        {activeTab === "summary" && (
          <ChoiceConnectSummaryPanel
            hideTitle
            api={api}
            queryScope={mode}
            title={isAdmin ? "Choice Connect Summary" : "My Applications Summary"}
            showAllSources={isAdmin}
          />
        )}

        {activeTab === "referral-links" && (
          <div className="space-y-6">
            <ChoiceConnectSsoLoginButton
              api={api}
              label={isAdmin ? "Open Choice Connect portal" : "Open Choice Connect"}
              description={
                isAdmin
                  ? "Login as the current admin or team member. Credit-card, loan, and insurance referrals show under their name."
                  : "Login to your Choice Connect agent dashboard."
              }
            />
            <ChoiceConnectReferralLinksPanel
              hideTitle
              api={api}
              queryScope={mode}
              title={isAdmin ? "Referral Links" : "My Referral Links"}
              description={
                isAdmin
                  ? "Generate Choice Connect referral links for credit cards, loans, and other products."
                  : "Share these links with customers for credit cards and loans."
              }
              showAgentCodeFilter={isAdmin}
            />
          </div>
        )}

        {activeTab === "onboarding" && canOnboard && api.onboardAgent && (
          <ChoiceConnectOnboardPanel
            hideTitle
            api={{ onboardAgent: api.onboardAgent }}
          />
        )}

        {activeTab === "sso" && canOnboard && (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Secure single sign-on as the logged-in admin or team member. Their
              credit-card, loan, and vehicle-insurance referrals appear on their Choice
              Connect dashboard.
            </p>
            <ChoiceConnectSsoLoginButton api={api} />
          </div>
        )}
      </div>
    </div>
  );
}
