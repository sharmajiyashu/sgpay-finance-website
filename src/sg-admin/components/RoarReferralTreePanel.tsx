"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  getRoarReferralTree,
  type RoarReferralTreeNode,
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
  const label = node.roleLabel;
  if (label === "Super Admin") return "violet";
  if (label.startsWith("State Head")) return "sky";
  if (label.startsWith("Sales Manager") || label === "ASM") return "amber";
  if (label.startsWith("Relationship") || label === "RM") return "emerald";
  if (node.userRole === "agent") return "orange";
  return "slate";
}

function toVisualNode(node: RoarReferralTreeNode): VisualTreeNode {
  const hasRate =
    typeof node.commissionPercent === "number" || node.payoutType === "flat";
  const rateText = hasRate ? payoutLabel(node) : "";
  const metaParts = [
    rateText || null,
    `Own: ${node.referralCount}`,
    `Team: ${node.subtreeReferralCount}`,
  ].filter(Boolean);

  return {
    key: node.id,
    name: node.name,
    roleLabel: node.roleLabel,
    roleTone: roleToneFor(node),
    subtitle: node.email,
    meta: metaParts.join(" · "),
    children: node.children.map(toVisualNode),
  };
}

export function RoarReferralTreePanel() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["roar-referral-tree"],
    queryFn: getRoarReferralTree,
  });

  const visualNodes = useMemo(
    () => (data?.tree || []).map(toVisualNode),
    [data?.tree]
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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 text-xs sm:text-sm">
        <span className="rounded-xl border border-border bg-background px-3 py-1.5">
          Total Roar enquiries: <strong>{data?.totalReferrals ?? 0}</strong>
        </span>
        <span className="rounded-xl border border-border bg-background px-3 py-1.5">
          Staff in tree: <strong>{data?.totalStaff ?? 0}</strong>
        </span>
      </div>

      <VisualOrgTree
        nodes={visualNodes}
        totalCount={data?.totalStaff ?? 0}
        emptyMessage="No referral tree nodes found."
      />
    </div>
  );
}
