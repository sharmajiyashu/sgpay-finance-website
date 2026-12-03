"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  getFilteredSidebarNav,
  isSidebarNavSection,
  type SidebarNavEntry,
} from "@/sg-admin/lib/sidebar-nav";
import { clearToken, getAuthUser, type AuthUser } from "@/sg-admin/lib/api";
import {
  readSidebarBadge,
  useSidebarCounts,
  type SidebarCounts,
} from "@/sg-admin/lib/services/sidebarCountsService";
import { PanelSidebar, type PanelNavEntry } from "@/components/panel/PanelSidebar";

function toPanelEntries(
  entries: SidebarNavEntry[],
  counts?: SidebarCounts
): PanelNavEntry[] {
  return entries.map((entry) => {
    if (isSidebarNavSection(entry)) {
      return {
        title: entry.title,
        href: entry.href,
        icon: entry.icon,
        badgeCount: readSidebarBadge(counts, entry.badgeKey),
        matchPrefixes: entry.matchPrefixes,
        items: entry.items.map((item) => ({
          title: item.title,
          href: item.href,
          icon: item.icon,
          exact: item.exact,
          matchPrefixes: item.matchPrefixes,
          badgeCount: readSidebarBadge(counts, item.badgeKey),
        })),
      };
    }

    return {
      title: entry.title,
      href: entry.href,
      icon: entry.icon,
      exact: entry.exact,
      matchPrefixes: entry.matchPrefixes,
      badgeCount: readSidebarBadge(counts, entry.badgeKey),
    };
  });
}

export function DashboardSidebar({
  onNavigate,
  onCloseMobile,
}: {
  onNavigate?: () => void;
  onCloseMobile?: () => void;
} = {}) {
  const router = useRouter();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const { data: counts } = useSidebarCounts();

  useEffect(() => {
    queueMicrotask(() => setAuthUser(getAuthUser()));
  }, []);

  const handleLogout = () => {
    clearToken();
    router.push("/login");
  };

  const navEntries = toPanelEntries(getFilteredSidebarNav(authUser), counts);

  return (
    <PanelSidebar
      brandHref="/admin/dashboard"
      panelLabel="Admin"
      sidebarClassName="sg-admin-sidebar"
      entries={navEntries}
      onLogout={handleLogout}
      onNavigate={onNavigate}
      onCloseMobile={onCloseMobile}
    />
  );
}
