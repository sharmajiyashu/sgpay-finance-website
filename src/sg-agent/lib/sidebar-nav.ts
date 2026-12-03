import {
  IconLayoutDashboard,
  IconUser,
  IconCreditCard,
  IconUsersGroup,
  IconCoin,
  IconShield,
  IconBuildingBank,
} from "@tabler/icons-react";

export interface AgentSidebarNavItem {
  title: string;
  href: string;
  icon?: React.ElementType;
  badgeKey?: "roarPending";
  matchPrefixes?: string[];
}

export interface AgentSidebarNavSection {
  title: string;
  href: string;
  icon: React.ElementType;
  items: AgentSidebarNavItem[];
  matchPrefixes?: string[];
}

export type AgentSidebarNavEntry = AgentSidebarNavItem | AgentSidebarNavSection;

export function isAgentSidebarNavSection(
  entry: AgentSidebarNavEntry
): entry is AgentSidebarNavSection {
  return "items" in entry && Array.isArray(entry.items);
}

export const agentSidebarNav: AgentSidebarNavEntry[] = [
  { title: "Dashboard", href: "/agent/dashboard", icon: IconLayoutDashboard },
  { title: "Downline", href: "/agent/downline", icon: IconUsersGroup },
  { title: "Commissions", href: "/agent/commissions", icon: IconCoin },
  {
    title: "Credit Card",
    href: "/agent/choice-connect/credit-card",
    icon: IconCreditCard,
    matchPrefixes: [
      "/agent/choice-connect/credit-card",
      "/agent/choice-connect/roar-bank-enquiry",
      "/agent/choice-connect/summary",
      "/agent/choice-connect/referral-links",
    ],
    items: [
      {
        title: "Choice Connect",
        href: "/agent/choice-connect/credit-card",
        matchPrefixes: [
          "/agent/choice-connect/summary",
          "/agent/choice-connect/referral-links",
        ],
      },
      { title: "Roar Bank", href: "/agent/choice-connect/roar-bank-enquiry", badgeKey: "roarPending" },
    ],
  },
  {
    title: "Loans",
    href: "/agent/choice-connect/loans",
    icon: IconBuildingBank,
  },
  {
    title: "Insurance",
    href: "/agent/insurance/motor",
    icon: IconShield,
    matchPrefixes: ["/agent/insurance"],
    items: [
      { title: "Motor Apply", href: "/agent/insurance/motor" },
      { title: "Summary", href: "/agent/insurance/summary" },
      { title: "Referral Links", href: "/agent/insurance/referral-links" },
    ],
  },
  { title: "Profile", href: "/agent/profile", icon: IconUser },
];
