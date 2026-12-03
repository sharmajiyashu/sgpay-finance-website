"use client";

import { useMemo } from "react";
import {
  buildTeamHierarchy,
  countTreeNodes,
  flattenTeamTree,
  isDummyTeamMember,
  isSuperAdminMember,
  memberDetailHref,
  memberRoleLabel,
  normalizeTeamMember,
} from "@/sg-admin/lib/team-utils";
import { teamFullName, type TeamTreeNode } from "@/sg-admin/lib/types/hierarchy";
import {
  VisualOrgTree,
  type VisualRoleTone,
  type VisualTreeNode,
} from "@/sg-admin/components/VisualOrgTree";

function roleToneFor(label: string): VisualRoleTone {
  if (label === "Super Admin") return "violet";
  if (label.startsWith("State Head")) return "sky";
  if (label.startsWith("Sales Manager")) return "amber";
  if (label.startsWith("Relationship")) return "emerald";
  if (label.includes("Distributor") || label === "Retailer" || label === "Agent") {
    return "orange";
  }
  return "slate";
}

function toVisualNode(node: TeamTreeNode, index: number): VisualTreeNode {
  const label = memberRoleLabel(node);
  const id = node._id || node.id || `${teamFullName(node)}-${index}`;

  return {
    key: id,
    name: teamFullName(node),
    roleLabel: label,
    roleTone: roleToneFor(label),
    href: memberDetailHref(node),
    subtitle: [node.email, node.mobile].filter(Boolean).join(" · "),
    meta: [node.stateCode, node.territory || node.city]
      .filter(Boolean)
      .join(" · "),
    isActive: node.isActive,
    children: (node.children || []).map(toVisualNode),
  };
}

export function OrganizationTree({
  tree,
  isLoading,
  error,
  mode = "all",
}: {
  tree?: TeamTreeNode[];
  isLoading?: boolean;
  error?: Error | null;
  mode?: "all" | "agents";
}) {
  const { visualNodes, totalCount } = useMemo(() => {
    const flat = flattenTeamTree(tree)
      .map(normalizeTeamMember)
      .filter((member) => !isDummyTeamMember(member))
      .filter((member) =>
        mode === "agents"
          ? member.userRole === "agent" || Boolean(member.agentType)
          : true
      );

    const hierarchy = buildTeamHierarchy(flat);
    const total =
      mode === "agents"
        ? countTreeNodes(hierarchy)
        : countTreeNodes(hierarchy.filter((node) => !isSuperAdminMember(node))) ||
          countTreeNodes(hierarchy);

    return {
      visualNodes: hierarchy.map(toVisualNode),
      totalCount: total,
    };
  }, [tree, mode]);

  if (isLoading) {
    return (
      <p className="text-sm text-muted-foreground">
        {mode === "agents" ? "Loading agent tree…" : "Loading organization tree…"}
      </p>
    );
  }
  if (error) {
    return (
      <p className="text-sm text-destructive">
        {error.message || "Failed to load tree"}
      </p>
    );
  }

  return (
    <VisualOrgTree
      nodes={visualNodes}
      totalCount={totalCount}
      emptyMessage={
        mode === "agents"
          ? "No agent hierarchy found."
          : "No team hierarchy found."
      }
    />
  );
}
