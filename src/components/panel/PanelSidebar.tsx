"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { IconChevronDown, IconLogout, IconX } from "@tabler/icons-react";
import { twMerge } from "tailwind-merge";
import { SITE_CONFIG } from "@/lib/config/env";
import { PendingCountBadge } from "@/components/ui/PendingCountBadge";

export interface PanelNavItem {
  title: string;
  href: string;
  icon?: React.ElementType;
  badgeCount?: number;
  exact?: boolean;
  matchPrefixes?: string[];
}

export interface PanelNavSection {
  title: string;
  href: string;
  icon: React.ElementType;
  items: PanelNavItem[];
  badgeCount?: number;
  matchPrefixes?: string[];
}

export type PanelNavEntry = PanelNavItem | PanelNavSection;

export function isPanelNavSection(entry: PanelNavEntry): entry is PanelNavSection {
  return "items" in entry && Array.isArray(entry.items);
}

export function isNavItemActive(item: PanelNavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  if (pathname === item.href || pathname.startsWith(`${item.href}/`)) return true;
  return (
    item.matchPrefixes?.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    ) ?? false
  );
}

function matchesSection(section: PanelNavSection, pathname: string): boolean {
  if (section.items.some((item) => isNavItemActive(item, pathname))) {
    return true;
  }
  return (
    section.matchPrefixes?.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
    ) ?? false
  );
}

function SidebarLink({
  item,
  active,
  nested = false,
  onClick,
}: {
  item: PanelNavItem;
  active: boolean;
  nested?: boolean;
  onClick?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      scroll={false}
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={twMerge(
        "group relative flex items-center overflow-hidden font-medium transition-colors duration-150",
        nested
          ? "gap-2 rounded-md px-2.5 py-1.5 text-xs"
          : "gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px]",
        active
          ? "sg-panel-nav-active text-white font-semibold"
          : "text-white/80 hover:bg-white/10 hover:text-white"
      )}
    >
      {active && (
        <span
          className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-white"
          aria-hidden
        />
      )}
      {Icon && (
        <Icon
          className={nested ? "h-3.5 w-3.5 shrink-0" : "h-4 w-4 shrink-0"}
        />
      )}
      <span className="flex-1 truncate">{item.title}</span>
      <PendingCountBadge count={item.badgeCount} />
    </Link>
  );
}

export interface PanelSidebarProps {
  brandHref: string;
  panelLabel: string;
  sidebarClassName: string;
  entries: PanelNavEntry[];
  onLogout: () => void;
  onNavigate?: () => void;
  onCloseMobile?: () => void;
}

export function PanelSidebar({
  brandHref,
  panelLabel,
  sidebarClassName,
  entries,
  onLogout,
  onNavigate,
  onCloseMobile,
}: PanelSidebarProps) {
  const pathname = usePathname();
  const [preferredSection, setPreferredSection] = useState<{
    pathname: string;
    title: string;
  } | null>(null);
  const [manualToggles, setManualToggles] = useState<{
    pathname: string;
    map: Record<string, boolean>;
  }>({ pathname, map: {} });

  const matchingSections = entries.filter(
    (entry): entry is PanelNavSection =>
      isPanelNavSection(entry) && matchesSection(entry, pathname)
  );

  const activeSectionTitle =
    preferredSection?.pathname === pathname &&
    matchingSections.some((s) => s.title === preferredSection.title)
      ? preferredSection.title
      : (matchingSections[0]?.title ?? null);

  const currentMap = manualToggles.pathname === pathname ? manualToggles.map : {};

  const toggleSection = (title: string) => {
    const currentlyOpen = currentMap[title] ?? title === activeSectionTitle;
    setManualToggles({
      pathname,
      map: { ...currentMap, [title]: !currentlyOpen },
    });
  };

  return (
    <div
      className={twMerge(
        "flex h-full w-full flex-col text-white select-none",
        sidebarClassName
      )}
    >
      <div className="flex h-12 shrink-0 items-center justify-between gap-2 border-b border-white/10 px-3">
        <Link
          href={brandHref}
          onClick={onNavigate}
          className="flex min-w-0 items-center gap-2 rounded-lg bg-white px-2.5 py-1 shadow-xs transition-opacity hover:opacity-95"
        >
          <Image
            src="/img/logo.png"
            alt={SITE_CONFIG.name}
            width={110}
            height={28}
            className="h-6 w-auto max-w-[104px] object-contain"
            priority
          />
        </Link>

        <div className="flex items-center gap-1">
          <span className="rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/90">
            {panelLabel}
          </span>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-white/80 transition-colors hover:bg-white/15 hover:text-white lg:hidden"
              aria-label="Close sidebar"
            >
              <IconX className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <nav
        aria-label={`${panelLabel} navigation`}
        className="sg-sidebar-scroll flex-1 space-y-0.5 px-2 py-2.5"
      >
        {entries.map((entry) => {
          if (isPanelNavSection(entry)) {
            const SectionIcon = entry.icon;
            const isSectionActive = entry.title === activeSectionTitle;
            const isOpen = currentMap[entry.title] ?? isSectionActive;
            const sectionBadge = entry.items.reduce(
              (sum, item) => sum + (item.badgeCount ?? 0),
              entry.badgeCount ?? 0
            );

            return (
              <div key={entry.title} className="space-y-0.5">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => toggleSection(entry.title)}
                  className={twMerge(
                    "group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors duration-150",
                    isSectionActive
                      ? "bg-white/15 text-white font-semibold"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                  )}
                >
                  <SectionIcon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 truncate text-left">{entry.title}</span>
                  {!isOpen && <PendingCountBadge count={sectionBadge} />}
                  <IconChevronDown
                    className={twMerge(
                      "h-3.5 w-3.5 shrink-0 opacity-75 transition-transform duration-200",
                      isOpen && "rotate-180"
                    )}
                  />
                </button>

                {isOpen && (
                  <div className="ml-3.5 space-y-0.5 border-l border-white/15 pl-2">
                    {entry.items.map((item) => (
                      <SidebarLink
                        key={`${entry.title}-${item.href}`}
                        item={item}
                        nested
                        active={isNavItemActive(item, pathname) && isSectionActive}
                        onClick={() => {
                          setPreferredSection({
                            pathname: item.href,
                            title: entry.title,
                          });
                          onNavigate?.();
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          }

          return (
            <SidebarLink
              key={entry.href}
              item={entry}
              active={isNavItemActive(entry, pathname)}
              onClick={onNavigate}
            />
          );
        })}
      </nav>

      <div className="mt-auto shrink-0 border-t border-white/10 p-2">
        <button
          type="button"
          onClick={onLogout}
          className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-white/85 transition-colors hover:bg-red-500/20 hover:text-white"
        >
          <IconLogout className="h-4 w-4 shrink-0" />
          <span>Log out</span>
        </button>
      </div>
    </div>
  );
}
