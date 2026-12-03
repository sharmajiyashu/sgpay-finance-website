"use client";

import type React from "react";
import { twMerge } from "tailwind-merge";
import { PendingCountBadge } from "@/components/ui/PendingCountBadge";

export interface PanelTabItem<T extends string = string> {
  id: T;
  label: string;
  icon?: React.ElementType;
  badgeCount?: number;
}

export function PanelTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
  ariaLabel = "View tabs",
  className,
}: {
  tabs: PanelTabItem<T>[];
  activeTab: T;
  onChange: (tabId: T) => void;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={twMerge(
        "inline-flex flex-wrap items-center gap-1 rounded-xl border border-border bg-muted/50 p-1",
        className
      )}
    >
      {tabs.map((tab) => {
        const Icon = tab.icon;
        const isActive = tab.id === activeTab;

        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={twMerge(
              "inline-flex cursor-pointer items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all",
              isActive
                ? "bg-primary text-primary-foreground shadow-xs"
                : "text-muted-foreground hover:bg-background/80 hover:text-foreground"
            )}
          >
            {Icon && <Icon className="h-4 w-4 shrink-0" />}
            <span>{tab.label}</span>
            <PendingCountBadge count={tab.badgeCount} />
          </button>
        );
      })}
    </div>
  );
}
