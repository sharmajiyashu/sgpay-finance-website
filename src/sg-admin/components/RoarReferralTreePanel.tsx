"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { IconRefresh } from "@tabler/icons-react";
import {
  getRoarReferralTree,
  type RoarReferralTreeNode,
  type RoarReferralTreeResponse,
} from "@/sg-admin/lib/services/roarReferralService";
import { formatCommissionRate } from "@/lib/choiceConnect/types";
import {
  VisualOrgTree,
  type VisualRoleTone,
  type VisualTreeNode,
} from "@/sg-admin/components/VisualOrgTree";

function payoutLabel(node: RoarReferralTreeNode) {
  return formatCommissionRate({
    payoutType: node.payoutType,
    percent: node.commissionPercent,
    flatAmount: node.flatAmount,
  });
}

function roleToneFor(node: RoarReferralTreeNode): VisualRoleTone {
  const label = node.roleLabel || "";
  if (label === "Super Admin") return "violet";
  if (label.startsWith("State Head")) return "sky";
  if (label.startsWith("Sales Manager") || label === "ASM") return "amber";
  if (label.startsWith("Relationship") || label === "RM") return "emerald";
  if (node.userRole === "agent") return "orange";
  return "slate";
}

function memberHref(node: RoarReferralTreeNode, linkMembers: boolean): string | null {
  if (!linkMembers) return null;
  if (node.userRole === "agent") return `/admin/agents/view/${node.id}`;
  if (node.roleKey === "super_admin") return null;
  if (node.userRole === "admin") return `/admin/teams/view/${node.id}`;
  return null;
}

function toVisualNode(
  node: RoarReferralTreeNode,
  linkMembers: boolean
): VisualTreeNode {
  const hasRate =
    Boolean(node.commissionSource && node.commissionSource !== "none") &&
    ((typeof node.commissionPercent === "number" && node.commissionPercent > 0) ||
      (node.payoutType === "flat" && Boolean(node.flatAmount)));
  const rateText = hasRate ? payoutLabel(node) : "";
  const resolvedCount = node.subtreeResolvedCount ?? node.resolvedCount ?? 0;
  const metaParts = [
    rateText || null,
    `Own: ${node.referralCount}`,
    `Team: ${node.subtreeReferralCount}`,
    resolvedCount > 0 ? `Resolved: ${resolvedCount}` : null,
  ].filter(Boolean);

  return {
    key: node.id,
    name: node.name,
    roleLabel: node.roleLabel || "Staff",
    roleTone: roleToneFor(node),
    href: memberHref(node, linkMembers),
    subtitle: node.email,
    meta: metaParts.join(" · "),
    isActive: node.isActive !== false,
    children: (node.children || []).map((child) => toVisualNode(child, linkMembers)),
  };
}

export function RoarReferralTreePanel({
  getTree = getRoarReferralTree,
  queryKey = ["roar-referral-tree"],
  linkMembers = true,
}: {
  getTree?: () => Promise<RoarReferralTreeResponse>;
  queryKey?: unknown[];
  linkMembers?: boolean;
} = {}) {
  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey,
    queryFn: getTree,
  });

  const visualNodes = useMemo(
    () => (data?.tree || []).map((node) => toVisualNode(node, linkMembers)),
    [data?.tree, linkMembers]
  );

  if (isLoading) {
    return <p className="text-sm text-muted-foreground">Loading tree…</p>;
  }

  if (error) {
    return (
      <p className="text-sm text-destructive">
        {error instanceof Error ? error.message : "Failed to load tree"}
      </p>
    );
  }

  const totalReferrals = data?.totalReferrals ?? 0;
  const attributedReferrals = data?.attributedReferrals ?? 0;
  const unattributedReferrals = Math.max(0, totalReferrals - attributedReferrals);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2 text-xs sm:text-sm">
          <span className="rounded-xl border border-border bg-background px-3 py-1.5">
            Total Roar enquiries: <strong>{totalReferrals}</strong>
          </span>
          <span className="rounded-xl border border-border bg-background px-3 py-1.5">
            Attributed: <strong>{attributedReferrals}</strong>
          </span>
          {unattributedReferrals > 0 ? (
            <span className="rounded-xl border border-border bg-background px-3 py-1.5 text-muted-foreground">
              Direct / Unattributed: <strong className="text-foreground">{unattributedReferrals}</strong>
            </span>
          ) : null}
          <span className="rounded-xl border border-border bg-background px-3 py-1.5">
            Staff in tree: <strong>{data?.totalStaff ?? 0}</strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-60"
        >
          <IconRefresh className={`h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <VisualOrgTree
        nodes={visualNodes}
        totalCount={data?.totalStaff ?? 0}
        emptyMessage="No referral tree nodes found."
      />
    </div>
  );
}
