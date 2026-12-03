"use client";

import { useMemo } from "react";
import { createdByLabel, personLabel } from "@/sg-admin/lib/created-by";
import {
  AGENT_TYPE_LABELS,
  COMMISSION_LEVEL_LABELS,
} from "@/sg-admin/lib/types/hierarchy";
import type { CreateTreeNode } from "@/sg-admin/lib/types/create-tree";
import { agentDetailHref, teamDetailHref } from "@/sg-admin/lib/team-utils";
import {
  VisualOrgTree,
  type VisualRoleTone,
  type VisualTreeNode,
} from "@/sg-admin/components/VisualOrgTree";

function roleLabel(node: CreateTreeNode): string {
  if (node.designation) {
    const label = COMMISSION_LEVEL_LABELS[node.designation];
    if (label) return label;
  }
  if (node.agentType) {
    const label =
      AGENT_TYPE_LABELS[node.agentType as keyof typeof AGENT_TYPE_LABELS];
    if (label) return label;
  }
  return node.userRole === "agent" ? "Agent" : node.userRole || "Staff";
}

function roleTone(node: CreateTreeNode): VisualRoleTone {
  const label = roleLabel(node);
  if (label === "Super Admin") return "violet";
  if (label.startsWith("State Head")) return "sky";
  if (label.startsWith("Sales Manager")) return "amber";
  if (label.startsWith("Relationship")) return "emerald";
  if (node.userRole === "agent") return "orange";
  return "slate";
}

function detailHref(node: CreateTreeNode): string | null {
  if (node.userRole === "agent") return agentDetailHref(node._id);
  if (node.userRole === "admin") return teamDetailHref(node._id);
  return null;
}

function toVisualNode(node: CreateTreeNode): VisualTreeNode {
  return {
    key: node._id,
    name: personLabel(node),
    roleLabel: roleLabel(node),
    roleTone: roleTone(node),
    href: detailHref(node),
    subtitle: [
      node.email,
      `By ${createdByLabel(node)}`,
    ]
      .filter(Boolean)
      .join(" · "),
    meta: `${node.directCount} direct`,
    children: (node.children || []).map(toVisualNode),
  };
}

export function CreateTree({ tree }: { tree: CreateTreeNode[] }) {
  const visualNodes = useMemo(() => tree.map(toVisualNode), [tree]);

  if (tree.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No one created under this person yet.
      </p>
    );
  }

  return (
    <VisualOrgTree
      nodes={visualNodes}
      searchable={tree.length > 5}
      emptyMessage="No one created under this person yet."
    />
  );
}
