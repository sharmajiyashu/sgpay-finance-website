"use client";

import React, { useEffect, useRef, useState } from "react";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import {
  IconChevronDown,
  IconLayoutSidebarLeftCollapse,
  IconLayoutSidebarLeftExpand,
  IconLogout,
  IconMenu2,
  IconX,
} from "@tabler/icons-react";
import { usePathname } from "next/navigation";
import { twMerge } from "tailwind-merge";

export interface PanelShellProps {
  renderSidebar: (closeMobile: () => void) => React.ReactNode;
  userName: string;
  userSubtext?: string;
  onLogout: () => void;
  panelTitle?: string;
  headerActions?: React.ReactNode;
  footer?: React.ReactNode;
  shellBgClassName?: string;
  contentMaxWidthClassName?: string;
  children: React.ReactNode;
}

export function PanelShell({
  renderSidebar,
  userName,
  userSubtext,
  onLogout,
  panelTitle,
  headerActions,
  footer,
  shellBgClassName = "bg-gradient-to-br from-slate-50 via-white to-primary/5",
  contentMaxWidthClassName = "max-w-7xl",
  children,
}: PanelShellProps) {
  const [desktopOpen, setDesktopOpen] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const mainRef = useRef<HTMLElement>(null);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    queueMicrotask(() => setMobileOpen(false));
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen]);

  return (
    <div className={twMerge("flex h-dvh overflow-hidden", shellBgClassName)}>
      {mobileOpen && (
        <button
          type="button"
          className="fixed inset-0 z-30 bg-slate-900/45 backdrop-blur-[1px] lg:hidden"
          aria-label="Close sidebar"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        aria-label="Sidebar"
        className={twMerge(
          "z-40 shrink-0 overflow-hidden transition-[width,transform] duration-200 ease-out max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:w-56",
          mobileOpen ? "max-lg:translate-x-0" : "max-lg:-translate-x-full max-lg:invisible",
          desktopOpen ? "lg:w-56" : "lg:w-0 lg:invisible"
        )}
      >
        <div className="flex h-full w-56 flex-col overflow-hidden shadow-lg">
          {renderSidebar(() => setMobileOpen(false))}
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center gap-2 border-b border-border/60 bg-white/85 px-3 shadow-xs backdrop-blur-md sm:gap-3 sm:px-5">
          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
            aria-label={mobileOpen ? "Hide sidebar" : "Show sidebar"}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <IconX className="h-4 w-4" /> : <IconMenu2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setDesktopOpen((open) => !open)}
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:flex"
            aria-label={desktopOpen ? "Collapse sidebar" : "Expand sidebar"}
            aria-expanded={desktopOpen}
          >
            {desktopOpen ? (
              <IconLayoutSidebarLeftCollapse className="h-4 w-4" />
            ) : (
              <IconLayoutSidebarLeftExpand className="h-4 w-4" />
            )}
          </button>

          {panelTitle && (
            <span className="hidden text-xs font-semibold uppercase tracking-wider text-muted-foreground sm:inline-block">
              {panelTitle}
            </span>
          )}

          <div className="flex min-w-0 flex-1 items-center justify-end gap-2 sm:gap-3">
            {headerActions}

            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="flex min-w-0 cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium text-card-foreground transition-colors hover:bg-muted sm:px-2.5">
                <span className="max-w-[140px] truncate sm:max-w-[180px]">
                  {userName}
                </span>
                <IconChevronDown className="h-3.5 w-3.5 shrink-0 opacity-60" />
              </DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content
                  className="z-50 min-w-[180px] rounded-lg border border-border bg-background p-1 shadow-lg"
                  sideOffset={6}
                  align="end"
                >
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-medium break-words">{userName}</p>
                    {userSubtext && (
                      <p className="text-xs text-muted-foreground break-words">
                        {userSubtext}
                      </p>
                    )}
                  </div>
                  <DropdownMenu.Separator className="my-1 h-px bg-border" />
                  <DropdownMenu.Item
                    className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground"
                    onSelect={onLogout}
                  >
                    <IconLogout className="h-4 w-4" />
                    Log out
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </div>
        </header>

        <main
          ref={mainRef}
          className="min-h-0 min-w-0 flex-1 overflow-auto p-3.5 sm:p-5"
          id="main-content"
        >
          <div
            key={pathname}
            className={twMerge(
              "mx-auto min-w-0 break-words animate-in fade-in duration-150",
              contentMaxWidthClassName
            )}
          >
            {children}
          </div>
        </main>

        {footer}
      </div>
    </div>
  );
}
