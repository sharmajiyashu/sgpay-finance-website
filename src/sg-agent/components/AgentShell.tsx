"use client";

import React, { useEffect, useState } from "react";
import { AgentSidebar } from "@/sg-agent/components/AgentSidebar";
import { useRouter } from "next/navigation";
import { clearToken, getAuthUser, type AuthUser } from "@/sg-agent/lib/api";
import { PanelShell } from "@/components/panel/PanelShell";

function displayName(user: AuthUser | null): string {
  if (!user) return "—";
  return user.name ?? user.email ?? "—";
}

export function AgentShell({ children }: { children: React.ReactNode }) {
  const [authUser, setAuthUserState] = useState<AuthUser | null>(null);
  const router = useRouter();

  useEffect(() => {
    queueMicrotask(() => setAuthUserState(getAuthUser()));
  }, []);

  const handleLogout = () => {
    clearToken();
    router.push("/login");
  };

  return (
    <PanelShell
      panelTitle="Agent Panel"
      userName={displayName(authUser)}
      userSubtext={authUser?.email}
      onLogout={handleLogout}
      shellBgClassName="bg-gradient-to-br from-slate-50 via-white to-sky-50"
      contentMaxWidthClassName="max-w-5xl"
      renderSidebar={(closeMobile) => (
        <AgentSidebar onNavigate={closeMobile} onCloseMobile={closeMobile} />
      )}
    >
      {children}
    </PanelShell>
  );
}
