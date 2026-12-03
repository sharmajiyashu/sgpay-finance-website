"use client";

import { useRouter } from "next/navigation";
import {
  agentSidebarNav,
  isAgentSidebarNavSection,
  type AgentSidebarNavEntry,
} from "@/sg-agent/lib/sidebar-nav";
import { clearToken } from "@/sg-agent/lib/api";
import { useQuery } from "@tanstack/react-query";
import { getRoarReferralStats } from "@/sg-agent/lib/services/roarReferralService";
import { PanelSidebar, type PanelNavEntry } from "@/components/panel/PanelSidebar";

function toAgentPanelEntries(
  entries: AgentSidebarNavEntry[],
  roarPending: number
): PanelNavEntry[] {
  return entries.map((entry) => {
    if (isAgentSidebarNavSection(entry)) {
      return {
        title: entry.title,
        href: entry.href,
        icon: entry.icon,
        matchPrefixes: entry.matchPrefixes,
        items: entry.items.map((item) => ({
          title: item.title,
          href: item.href,
          icon: item.icon,
          matchPrefixes: item.matchPrefixes,
          badgeCount: item.badgeKey === "roarPending" ? roarPending : 0,
        })),
      };
    }

    return {
      title: entry.title,
      href: entry.href,
      icon: entry.icon,
      matchPrefixes: entry.matchPrefixes,
      badgeCount: entry.badgeKey === "roarPending" ? roarPending : 0,
    };
  });
}

export function AgentSidebar({
  onNavigate,
  onCloseMobile,
}: {
  onNavigate?: () => void;
  onCloseMobile?: () => void;
} = {}) {
  const router = useRouter();
  const { data: roarStats } = useQuery({
    queryKey: ["agent-roar-stats"],
    queryFn: getRoarReferralStats,
    staleTime: 15_000,
    refetchInterval: 30_000,
  });
  const roarPending = roarStats?.pending ?? 0;

  const handleLogout = () => {
    clearToken();
    router.push("/login");
  };

  const navEntries = toAgentPanelEntries(agentSidebarNav, roarPending);

  return (
    <PanelSidebar
      brandHref="/agent/dashboard"
      panelLabel="Agent"
      sidebarClassName="sg-agent-sidebar"
      entries={navEntries}
      onLogout={handleLogout}
      onNavigate={onNavigate}
      onCloseMobile={onCloseMobile}
    />
  );
}
