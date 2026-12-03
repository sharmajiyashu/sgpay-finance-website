"use client";

import type React from "react";
import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  IconCopy,
  IconExternalLink,
  IconHierarchy,
  IconLink,
  IconList,
  IconPlus,
} from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { EnquiriesPanel, type EnquiriesPanelApi } from "@/sg-admin/components/EnquiriesPanel";
import { RoarEnquiryCreateForm } from "@/components/roar/RoarEnquiryCreateForm";
import type { RoarReferralLink } from "@/components/roar/RoarReferralLinkPanel";
import { buildRoarReferralUrl } from "@/lib/config/env";
import { CommissionRatesCard } from "@/components/commissions/CommissionRatesCard";
import type { CommissionRatesResponse } from "@/sg-admin/lib/services/commissionService";
import { PanelTabs, type PanelTabItem } from "@/components/ui/PanelTabs";

export type RoarTabId = "list" | "create" | "referral" | "tree";

function resolveRoarTab(
  value: string | null,
  initialTab: RoarTabId,
  hasTree: boolean
): RoarTabId {
  if (value === "list" || value === "create" || value === "referral") return value;
  if (value === "tree" && hasTree) return "tree";
  if (initialTab === "tree" && !hasTree) return "list";
  return initialTab;
}

export function RoarBankEnquiryWorkspace(props: {
  title: string;
  subtitle: string;
  getLink: () => Promise<RoarReferralLink>;
  queryScope: string;
  createEnquiry: (body: {
    name: string;
    email: string;
    phone?: string;
  }) => Promise<{ applyUrl?: string }>;
  invalidateKeys: unknown[][];
  listPanel: {
    queryKeyPrefix: string;
    readOnly?: boolean;
    api?: EnquiriesPanelApi;
    categoryId?: string;
    serviceSlug: string;
  };
  getRates?: () => Promise<CommissionRatesResponse>;
  treePanel?: React.ReactNode;
  initialTab?: RoarTabId;
}) {
  return (
    <Suspense fallback={<p className="text-sm text-muted-foreground">Loading...</p>}>
      <RoarBankEnquiryWorkspaceInner {...props} />
    </Suspense>
  );
}

function RoarBankEnquiryWorkspaceInner({
  title,
  subtitle,
  getLink,
  queryScope,
  createEnquiry,
  invalidateKeys,
  listPanel,
  getRates,
  treePanel,
  initialTab = "list",
}: {
  title: string;
  subtitle: string;
  getLink: () => Promise<RoarReferralLink>;
  queryScope: string;
  createEnquiry: (body: {
    name: string;
    email: string;
    phone?: string;
  }) => Promise<{ applyUrl?: string }>;
  invalidateKeys: unknown[][];
  listPanel: {
    queryKeyPrefix: string;
    readOnly?: boolean;
    api?: EnquiriesPanelApi;
    categoryId?: string;
    serviceSlug: string;
  };
  getRates?: () => Promise<CommissionRatesResponse>;
  treePanel?: React.ReactNode;
  initialTab?: RoarTabId;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const hasTree = Boolean(treePanel);

  const [tab, setTabState] = useState<RoarTabId>(() =>
    resolveRoarTab(tabParam, initialTab, hasTree)
  );

  useEffect(() => {
    queueMicrotask(() =>
      setTabState(resolveRoarTab(tabParam, initialTab, hasTree))
    );
  }, [tabParam, initialTab, hasTree]);

  const setTab = useCallback(
    (next: RoarTabId) => {
      setTabState(next);
      const basePath = pathname.endsWith("/roar-referral-tree")
        ? pathname.replace(/\/roar-referral-tree$/, "/roar-bank-enquiry")
        : pathname;
      const params = new URLSearchParams(searchParams.toString());
      if (next === "list") params.delete("tab");
      else params.set("tab", next);
      const query = params.toString();
      router.replace(query ? `${basePath}?${query}` : basePath, { scroll: false });
    },
    [pathname, router, searchParams]
  );

  const tabs: PanelTabItem<RoarTabId>[] = [
    { id: "list", label: "List", icon: IconList },
    { id: "create", label: "Create", icon: IconPlus },
    { id: "referral", label: "Referral", icon: IconLink },
    ...(hasTree
      ? [{ id: "tree" as const, label: "Referral Tree", icon: IconHierarchy }]
      : []),
  ];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>
      </div>

      <PanelTabs
        tabs={tabs}
        activeTab={tab}
        onChange={setTab}
        ariaLabel="Roar Bank sections"
      />

      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6">
        <div className={tab === "list" ? "block" : "hidden"}>
          <EnquiriesPanel
            hideHeader
            defaultStatus=""
            categoryId={listPanel.categoryId}
            serviceSlug={listPanel.serviceSlug}
            readOnly={listPanel.readOnly}
            queryKeyPrefix={listPanel.queryKeyPrefix}
            api={listPanel.api}
          />
        </div>

        {tab === "create" ? (
          <div className="space-y-5">
            {getRates ? (
              <CommissionRatesCard
                getRates={getRates}
                queryKey={["commission-rates", queryScope]}
                highlight="roar"
                title="Your Roar Bank commission"
                description="You earn this when a customer completes a Roar Bank enquiry from your create or referral flow."
              />
            ) : null}
            <RoarEnquiryCreateForm
              createEnquiry={createEnquiry}
              invalidateKeys={invalidateKeys}
              onCreated={() => setTab("list")}
            />
          </div>
        ) : null}

        {tab === "referral" ? (
          <div className="space-y-5">
            {getRates ? (
              <CommissionRatesCard
                getRates={getRates}
                queryKey={["commission-rates", queryScope]}
                highlight="roar"
                title="Earn when you share this link"
                description="Customers who open your referral link are attributed to you. Your Roar Bank payout is highlighted below."
              />
            ) : null}
            <ReferralPanel getLink={getLink} queryScope={queryScope} />
          </div>
        ) : null}

        {tab === "tree" && treePanel ? treePanel : null}
      </div>
    </div>
  );
}

function ReferralPanel({
  getLink,
  queryScope,
}: {
  getLink: () => Promise<RoarReferralLink>;
  queryScope: string;
}) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["roar-referral-link", queryScope],
    queryFn: getLink,
    staleTime: 5 * 60 * 1000,
  });

  const shareUrl = data?.code ? buildRoarReferralUrl(data.code) : "";

  const copy = async () => {
    if (!shareUrl) return;
    await navigator.clipboard.writeText(shareUrl);
    toast.success("Roar referral link copied");
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-foreground">Your referral link</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Share this link with customers. New website enquiries will show your name and role.
        </p>
      </div>
      <div className="rounded-xl border border-border bg-background p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <IconLink className="h-4 w-4 text-primary" />
          Roar referral URL
        </div>
        {isLoading ? <p className="mt-2 text-sm text-muted-foreground">Loading link…</p> : null}
        {error ? (
          <p className="mt-2 text-sm text-destructive">
            {error instanceof Error ? error.message : "Failed to load link"}
          </p>
        ) : null}
        {shareUrl ? (
          <p className="mt-2 break-all rounded-lg bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground">
            {shareUrl}
          </p>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={copy}
            disabled={!shareUrl}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-50"
          >
            <IconCopy className="h-4 w-4" />
            Copy link
          </button>
          {shareUrl ? (
            <a
              href={shareUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground hover:opacity-90"
            >
              <IconExternalLink className="h-4 w-4" />
              Open link
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
