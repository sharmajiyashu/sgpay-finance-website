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
    title: "Teams",
    href: "/admin/teams",
    icon: IconHierarchy,
    permission: "admin:team:get",
    matchPrefixes: ["/admin/teams"],
    items: [
      { title: "Members", href: "/admin/teams", permission: "admin:team:get", exact: true },
      { title: "Tree", href: "/admin/teams/tree", permission: "admin:team:get" },
    ],
  },
  {
    title: "Agents",
    href: "/admin/agents",
    icon: IconUsersGroup,
    permission: "admin:agent:get",
    badgeKey: "pendingAgents",
    matchPrefixes: ["/admin/agents"],
    items: [
      {
        title: "Members",
        href: "/admin/agents",
        permission: "admin:agent:get",
        exact: true,
        badgeKey: "pendingAgents",
      },
      { title: "Tree", href: "/admin/agents/tree", permission: "admin:agent:get" },
    ],
  },
  {
    title: "Roles",
    href: "/admin/roles",
    icon: IconShield,
    permission: "admin:roles:get",
  },
  {
    title: "Commissions",
    href: "/admin/commissions/rules",
    icon: IconCoin,
    permission: "admin:commission:get",
    matchPrefixes: ["/admin/commissions"],
    items: [
      { title: "Rules", href: "/admin/commissions/rules", permission: "admin:commission:get" },
      { title: "Ledger", href: "/admin/commissions/ledger", permission: "admin:commission:get" },
      { title: "My Wallet", href: "/admin/commissions/wallet", permission: "admin:commission:get" },
      {
        title: "Withdrawals",
        href: "/admin/commissions/withdrawals",
        permission: "admin:commission:get",
        badgeKey: "pendingWithdrawals",
      },
    ],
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
    items: [
      {
        title: "Choice Connect",
        href: "/admin/choice-connect/credit-card",
        permission: "admin:choice-connect:get",
      },
      {
        title: "Roar Bank Enquiry",
        href: "/admin/choice-connect/roar-bank-enquiry",
        permission: "admin:enquiry:get",
        badgeKey: "roarPending",
      },
      {
        title: "Roar Referral Tree",
        href: "/admin/choice-connect/roar-referral-tree",
        permission: "admin:enquiry:get",
      },
      {
        title: "Summary",
        href: "/admin/choice-connect/summary",
        permission: "admin:choice-connect:get",
      },
      {
        title: "Referral Links",
        href: "/admin/choice-connect/referral-links",
        permission: "admin:choice-connect:get",
      },
      {
        title: "Onboarding",
        href: "/admin/choice-connect/onboarding",
        permission: "admin:choice-connect:get",
      },
      {
        title: "SSO Login",
        href: "/admin/choice-connect/sso",
        permission: "admin:choice-connect:get",
      },
    ],
  },
  {
    title: "Loans",
    href: "/admin/choice-connect/loans",
    icon: IconBuildingBank,
    permission: "admin:choice-connect:get",
    items: [
      {
        title: "Apply",
        href: "/admin/choice-connect/loans",
        permission: "admin:choice-connect:get",
      },
      {
        title: "Summary",
        href: "/admin/choice-connect/summary",
        permission: "admin:choice-connect:get",
      },
      {
        title: "Referral Links",
        href: "/admin/choice-connect/referral-links",
        permission: "admin:choice-connect:get",
      },
    ],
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
    title: "Properties",
    href: "/admin/properties",
    icon: IconBuildingSkyscraper,
    permission: "admin:property:get",
    matchPrefixes: ["/admin/properties"],
    items: [
      { title: "Listings", href: "/admin/properties", permission: "admin:property:get", exact: true },
      { title: "Add Property", href: "/admin/properties/new", permission: "admin:property:create" },
    ],
  },
  {
    title: "Website Settings",
    href: "/admin/settings",
    icon: IconSettings,
    permission: "admin:settings:get",
  },
  {
    title: "Users",
    href: "/admin/users",
    icon: IconUsers,
    permission: "admin:user:get",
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
