import { get } from "@/sg-admin/lib/api";
import { ADMIN_API_PATHS } from "@/lib/config/env";

export interface RoarReferralLink {
  code: string;
  url: string;
}

export interface RoarReferralStatsMine {
  total: number;
  pending: number;
  inProgress: number;
  resolved: number;
  link: RoarReferralLink;
}

export interface RoarReferralStatsGlobal {
  total: number;
  attributed: number;
  pending: number;
  inProgress: number;
  resolved: number;
}

export interface RoarReferralTreeNode {
  id: string;
  name: string;
  email?: string;
  roleLabel: string;
  roleKey: string;
  userRole: string;
  isActive?: boolean;
  referralCount: number;
  subtreeReferralCount: number;
  pendingCount?: number;
  inProgressCount?: number;
  resolvedCount?: number;
  subtreeResolvedCount?: number;
  commissionPercent?: number;
  payoutType?: "percent" | "flat";
  flatAmount?: number;
  commissionSource?: "override" | "rule" | "none";
  children: RoarReferralTreeNode[];
}

export interface RoarReferralTreeResponse {
  tree: RoarReferralTreeNode[];
  totalReferrals: number;
  attributedReferrals?: number;
  totalStaff: number;
}

export async function getRoarReferralLink(): Promise<RoarReferralLink> {
  return get<RoarReferralLink>(ADMIN_API_PATHS.roarReferralLink);
}

export async function getRoarReferralStats(): Promise<{
  mine: RoarReferralStatsMine;
  global: RoarReferralStatsGlobal;
}> {
  return get(ADMIN_API_PATHS.roarReferralStats);
}

export async function getRoarReferralTree(): Promise<RoarReferralTreeResponse> {
  return get(ADMIN_API_PATHS.roarReferralTree);
}
