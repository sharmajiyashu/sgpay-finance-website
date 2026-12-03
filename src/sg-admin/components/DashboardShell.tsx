"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DashboardSidebar } from "@/sg-admin/components/DashboardSidebar";
import { IconHelp, IconUsersGroup } from "@tabler/icons-react";
import { useRouter } from "next/navigation";
import { clearToken, getAuthUser, type AuthUser } from "@/sg-admin/lib/api";
import { useSidebarCounts } from "@/sg-admin/lib/services/sidebarCountsService";
import { PendingCountBadge } from "@/components/ui/PendingCountBadge";
import { PanelShell } from "@/components/panel/PanelShell";

function displayName(user: AuthUser | null): string {
  if (!user) return "—";
  return user.name ?? user.email ?? "—";
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [authUser, setAuthUserState] = useState<AuthUser | null>(null);
  const router = useRouter();
  const { data: counts } = useSidebarCounts();

  useEffect(() => {
    queueMicrotask(() => setAuthUserState(getAuthUser()));
  }, []);

  const handleLogout = () => {
    clearToken();
    router.push("/login");
  };

  const headerActions = (
    <>
      {!!counts?.pendingEnquiries && (
        <Link
          href="/admin/enquiries"
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 sm:px-2.5"
        >
          <IconHelp className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Enquiries</span>
          <PendingCountBadge count={counts.pendingEnquiries} />
        </Link>
      )}
      {!!counts?.pendingAgents && (
        <Link
          href="/admin/agents?status=pending"
          className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800 transition-colors hover:bg-amber-100 sm:px-2.5"
        >
          <IconUsersGroup className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Agents</span>
          <PendingCountBadge count={counts.pendingAgents} />
        </Link>
      )}
    </>
  );

  return (
    <PanelShell
      panelTitle="Admin Panel"
      userName={displayName(authUser)}
      userSubtext={authUser?.roleName ?? authUser?.email}
      onLogout={handleLogout}
      headerActions={headerActions}
      contentMaxWidthClassName="max-w-7xl"
      renderSidebar={(closeMobile) => (
        <DashboardSidebar onNavigate={closeMobile} onCloseMobile={closeMobile} />
      )}
      footer={
        <footer className="shrink-0 border-t border-border bg-card px-4 py-2.5 sm:px-5">
          <div className="mx-auto max-w-7xl text-xs text-muted-foreground">
            © {new Date().getFullYear()} Sg Pay 4u
          </div>
        </footer>
      }
    >
      {children}
    </PanelShell>
  );
}
