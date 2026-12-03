import {
  IconLayoutDashboard,
  IconUsers,
  IconHelp,
  IconUsersGroup,
  IconCreditCard,
  IconSettings,
  IconShield,
  IconCoin,
  IconHierarchy,
  IconBuildingBank,
  IconBuildingSkyscraper,
} from "@tabler/icons-react";
import { hasAnyPermission, hasPermission } from "@/sg-admin/lib/permissions";
import type { AuthUser } from "@/sg-admin/lib/api";

export type SidebarBadgeKey =
  | "pendingEnquiries"
  | "pendingAgents"
  | "roarPending"
  | "pendingWithdrawals";

export interface SidebarNavItem {
  title: string;
  href: string;
  icon?: React.ElementType;
  permission?: string | string[];
  badgeKey?: SidebarBadgeKey;
  exact?: boolean;
  matchPrefixes?: string[];
}

export interface SidebarNavSection {
  title: string;
  href: string;
  icon: React.ElementType;
  items: SidebarNavItem[];
  permission?: string | string[];
  badgeKey?: SidebarBadgeKey;
  matchPrefixes?: string[];
}

export type SidebarNavEntry = SidebarNavItem | SidebarNavSection;

export function isSidebarNavSection(entry: SidebarNavEntry): entry is SidebarNavSection {
  return "items" in entry && Array.isArray(entry.items);
}

export const sidebarNav: SidebarNavEntry[] = [
  {
    title: "Dashboard",
    href: "/admin/dashboard",
    icon: IconLayoutDashboard,
    permission: "admin:dashboard:get",
  },
  {
    title: "Agents",
    href: "/admin/agents",
    icon: IconUsersGroup,
    permission: "admin:agent:get",
    badgeKey: "pendingAgents",
  },
  {
    title: "Enquiries",
    href: "/admin/enquiries",
    icon: IconHelp,
    permission: "admin:enquiry:get",
    badgeKey: "pendingEnquiries",
  },
  {
    title: "Credit Card",
    href: "/admin/choice-connect/credit-card",
    icon: IconCreditCard,
    permission: ["admin:choice-connect:get", "admin:enquiry:get"],
    matchPrefixes: [
      "/admin/choice-connect/credit-card",
      "/admin/choice-connect/roar-bank-enquiry",
      "/admin/choice-connect/roar-referral-tree",
      "/admin/choice-connect/summary",
      "/admin/choice-connect/referral-links",
      "/admin/choice-connect/onboarding",
      "/admin/choice-connect/sso",
    ],
    items: [
      {
        title: "Choice Connect",
        href: "/admin/choice-connect/credit-card",
        permission: "admin:choice-connect:get",
        matchPrefixes: [
          "/admin/choice-connect/summary",
          "/admin/choice-connect/referral-links",
          "/admin/choice-connect/onboarding",
          "/admin/choice-connect/sso",
        ],
      },
      {
        title: "Roar Bank",
        href: "/admin/choice-connect/roar-bank-enquiry",
        permission: "admin:enquiry:get",
        badgeKey: "roarPending",
        matchPrefixes: ["/admin/choice-connect/roar-referral-tree"],
      },
    ],
  },
  {
    title: "Loans",
    href: "/admin/choice-connect/loans",
    icon: IconBuildingBank,
    permission: "admin:choice-connect:get",
  },
  {
    title: "Insurance",
    href: "/admin/insurance/motor",
    icon: IconShield,
    permission: "admin:choice-connect:get",
    matchPrefixes: ["/admin/insurance"],
    items: [
      {
        title: "Motor Apply",
        href: "/admin/insurance/motor",
        permission: "admin:choice-connect:get",
      },
      {
        title: "Summary",
        href: "/admin/insurance/summary",
        permission: "admin:choice-connect:get",
      },
      {
        title: "Referral Links",
        href: "/admin/insurance/referral-links",
        permission: "admin:choice-connect:get",
      },
    ],
  },
  {
    title: "Users",
    href: "/admin/users",
    icon: IconUsers,
    permission: "admin:user:get",
  },
  {
    title: "Administration",
    href: "/admin/teams",
    icon: IconSettings,
    permission: [
      "admin:team:get",
      "admin:roles:get",
      "admin:commission:get",
      "admin:property:get",
      "admin:settings:get",
    ],
    matchPrefixes: [
      "/admin/teams",
      "/admin/roles",
      "/admin/commissions",
      "/admin/properties",
      "/admin/settings",
    ],
    items: [
      {
        title: "Teams",
        href: "/admin/teams",
        icon: IconHierarchy,
        permission: "admin:team:get",
      },
      {
        title: "Roles",
        href: "/admin/roles",
        icon: IconShield,
        permission: "admin:roles:get",
      },
      {
        title: "Commissions",
        href: "/admin/commissions",
        icon: IconCoin,
        permission: "admin:commission:get",
        badgeKey: "pendingWithdrawals",
      },
      {
        title: "Properties",
        href: "/admin/properties",
        icon: IconBuildingSkyscraper,
        permission: "admin:property:get",
      },
      {
        title: "Website Settings",
        href: "/admin/settings",
        icon: IconSettings,
        permission: "admin:settings:get",
      },
    ],
  },
];

function allowed(permission: string | string[] | undefined, user?: AuthUser | null): boolean {
  if (!permission) return true;
  if (Array.isArray(permission)) return hasAnyPermission(permission, user);
  return hasPermission(permission, user);
}

export function getFilteredSidebarNav(user?: AuthUser | null): SidebarNavEntry[] {
  return sidebarNav
    .filter((entry) => allowed(entry.permission, user))
    .map((entry) => {
      if (!isSidebarNavSection(entry)) return entry;
      return {
        ...entry,
        items: entry.items.filter((item) => allowed(item.permission, user)),
      };
    })
    .filter((entry) => !isSidebarNavSection(entry) || entry.items.length > 0);
}
