"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  IconEye,
  IconEyeOff,
  IconHierarchy,
  IconRefresh,
  IconSearch,
  IconUserPlus,
  IconUsers,
} from "@tabler/icons-react";
import { toast } from "sonner";
import { ADMIN_API_PATHS } from "@/lib/config/env";
import { listUrl, unwrapList } from "@/sg-admin/lib/paginated-list";
import {
  createTeamMember,
  getTeams,
  getTeamTree,
  regenerateTeamPassword,
  updateTeamMember,
} from "@/sg-admin/lib/services/teamService";
import {
  TEAM_DESIGNATION_LABELS,
  teamFullName,
  type TeamMember,
} from "@/sg-admin/lib/types/hierarchy";
import { designationLabel, teamDetailHref } from "@/sg-admin/lib/team-utils";
import { createdByLabel } from "@/sg-admin/lib/created-by";
import { DetailLink } from "@/sg-admin/components/DetailLink";
import { OrganizationTree } from "@/sg-admin/components/OrganizationTree";
import { Pagination } from "@/components/ui/Pagination";
import { PanelTabs, type PanelTabItem } from "@/components/ui/PanelTabs";
import { ExportExcelButton } from "@/components/ui/ExportExcelButton";
import {
  exportRowsToExcel,
  fetchAllPaginatedPages,
  formatExcelDate,
} from "@/lib/excelExport";
import {
  RecordCard,
  RecordCardField,
  RecordCardFields,
  RecordCardHeader,
  ResponsiveRecordList,
} from "@/components/ui/ResponsiveRecordList";
import { ChoiceConnectStatusBadge } from "@/components/choice-connect/ChoiceConnectStatusBadge";
import { hasPermission } from "@/sg-admin/lib/permissions";
import { getAuthUser, type AuthUser } from "@/sg-admin/lib/api";

export type TeamsTab = "list" | "tree";

const TEAMS_TABS: PanelTabItem<TeamsTab>[] = [
  { id: "list", label: "List View", icon: IconUsers },
  { id: "tree", label: "Tree View", icon: IconHierarchy },
];

const DESIGNATION_OPTIONS = [
  { value: "", label: "All designations" },
  { value: "state_head", label: "State Head (SH)" },
  { value: "asm", label: "Sales Manager (ASM)" },
  { value: "rm", label: "Relationship Manager (RM)" },
];

const PAGE_SIZE_OPTIONS = [10, 20, 50];

const ACTIVE_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "true", label: "Active" },
  { value: "false", label: "Inactive" },
];

function creatableDesignations(
  user: AuthUser | null
): Array<"state_head" | "asm" | "rm"> {
  const designation =
    typeof user?.designation === "string" ? user.designation : "super_admin";
  if (designation === "super_admin" || !designation) {
    return ["state_head", "asm", "rm"];
  }
  if (designation === "state_head") return ["asm"];
  if (designation === "asm") return ["rm"];
  return [];
}

function resolveTeamsTab(
  param: string | null,
  initialTab: TeamsTab
): TeamsTab {
  if (param === "tree") return "tree";
  if (param === "list") return "list";
  return initialTab;
}

export function TeamsWorkspace({ initialTab = "list" }: { initialTab?: TeamsTab }) {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Loading teams...</p>}
    >
      <TeamsWorkspaceInner initialTab={initialTab} />
    </Suspense>
  );
}

function TeamsWorkspaceInner({ initialTab }: { initialTab: TeamsTab }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");

  const [activeTab, setActiveTab] = useState<TeamsTab>(() =>
    resolveTeamsTab(tabParam, initialTab)
  );
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [designationFilter, setDesignationFilter] = useState("");
  const [stateCodeFilter, setStateCodeFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});

  useEffect(() => {
    queueMicrotask(() => setAuthUser(getAuthUser()));
  }, []);

  useEffect(() => {
    queueMicrotask(() => setActiveTab(resolveTeamsTab(tabParam, initialTab)));
  }, [tabParam, initialTab]);

  const canCreate = authUser ? hasPermission("admin:team:create", authUser) : false;
  const allowedDesignations = creatableDesignations(authUser);

  const [form, setForm] = useState({
    fullName: "",
    email: "",
    mobile: "",
    designation: "state_head" as "state_head" | "asm" | "rm",
    stateCode: "",
    territory: "",
    address: "",
    city: "",
    panCard: "",
  });

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  const handleTabChange = (nextTab: TeamsTab) => {
    setActiveTab(nextTab);
    if (nextTab !== "list") {
      setShowCreate(false);
    }
    const targetUrl =
      nextTab === "tree" ? "/admin/teams?tab=tree" : "/admin/teams";
    if (pathname === "/admin/teams/tree" || pathname === "/admin/teams") {
      router.replace(targetUrl, { scroll: false });
    }
  };

  const handleOpenCreate = () => {
    if (activeTab !== "list") {
      handleTabChange("list");
    }
    setForm((prev) => ({
      ...prev,
      designation: allowedDesignations.includes(prev.designation)
        ? prev.designation
        : (allowedDesignations[0] ?? "state_head"),
    }));
    setShowCreate(true);
  };

  const url = listUrl(ADMIN_API_PATHS.teams, page, debouncedSearch, pageSize, {
    designation: designationFilter || undefined,
    stateCode: stateCodeFilter || undefined,
    isActive: activeFilter || undefined,
  });

  const { data, isLoading, error } = useQuery({
    queryKey: [
      "admin-teams",
      page,
      pageSize,
      debouncedSearch,
      designationFilter,
      stateCodeFilter,
      activeFilter,
    ],
    queryFn: () => getTeams(url),
    enabled: activeTab === "list",
  });

  const treeQuery = useQuery({
    queryKey: ["admin-org-tree"],
    queryFn: getTeamTree,
    enabled: activeTab === "tree",
  });

  const { items: teams, pagination } = unwrapList<TeamMember>(
    data as Record<string, unknown> | undefined,
    "teams"
  );

  const createMutation = useMutation({
    mutationFn: createTeamMember,
    onSuccess: () => {
      setShowCreate(false);
      setForm({
        fullName: "",
        email: "",
        mobile: "",
        designation: allowedDesignations[0] || "state_head",
        stateCode: "",
        territory: "",
        address: "",
        city: "",
        panCard: "",
      });
      queryClient.invalidateQueries({ queryKey: ["admin-teams"] });
      queryClient.invalidateQueries({ queryKey: ["admin-org-tree"] });
      toast.success("Team member created and credentials emailed");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateTeamMember(id, { isActive }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-teams"] });
      queryClient.invalidateQueries({ queryKey: ["admin-org-tree"] });
      toast.success("Team member updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const passwordMutation = useMutation({
    mutationFn: regenerateTeamPassword,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-teams"] });
      toast.success("New password generated and emailed");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleExportExcel = async () => {
    const allMembers = await fetchAllPaginatedPages<TeamMember>({
      fetchPage: async (pageNum, limit) => {
        const exportUrl = listUrl(
          ADMIN_API_PATHS.teams,
          pageNum,
          debouncedSearch,
          limit,
          {
            designation: designationFilter || undefined,
            stateCode: stateCodeFilter || undefined,
            isActive: activeFilter || undefined,
          }
        );
        const res = await getTeams(exportUrl);
        const unwrapped = unwrapList<TeamMember>(
          res as unknown as Record<string, unknown>,
          "teams"
        );
        return {
          items: unwrapped.items,
          totalPages: unwrapped.pagination?.totalPages ?? 1,
        };
      },
    });
    if (allMembers.length === 0) return 0;
    return exportRowsToExcel({
      filename: "teams",
      sheetName: "Teams",
      rows: allMembers,
      columns: [
        { header: "Name", value: (m) => teamFullName(m) },
        { header: "Email", value: (m) => m.email || "" },
        { header: "Mobile", value: (m) => m.mobile || "" },
        { header: "Designation", value: (m) => designationLabel(m.designation) },
        { header: "State Code", value: (m) => m.stateCode || "" },
        { header: "Territory / City", value: (m) => m.territory || m.city || "" },
        { header: "Active", value: (m) => m.isActive !== false },
        {
          header: "Choice Connect",
          value: (m) =>
            m.choiceConnectProfile?.onboarded ? "Onboarded" : "Not onboarded",
        },
        {
          header: "Choice Agent Code",
          value: (m) => m.choiceConnectProfile?.agentCode || "",
        },
        { header: "Created By", value: (m) => createdByLabel(m) },
        { header: "Joined", value: (m) => formatExcelDate(m.createdAt) },
      ],
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Teams</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {activeTab === "tree"
              ? "Super Admin → State Head → ASM → RM → agents they added"
              : "All created team members — State Head, ASM, and RM"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {activeTab === "list" && <ExportExcelButton onExport={handleExportExcel} />}
          {canCreate && allowedDesignations.length > 0 && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-95"
            >
              <IconUserPlus className="h-4 w-4" />
              Add Team Member
            </button>
          )}
        </div>
      </div>

      <PanelTabs
        tabs={TEAMS_TABS}
        activeTab={activeTab}
        onChange={handleTabChange}
        ariaLabel="Teams views"
      />

      {activeTab === "tree" ? (
        <OrganizationTree
          tree={treeQuery.data?.tree}
          isLoading={treeQuery.isLoading}
          error={treeQuery.error instanceof Error ? treeQuery.error : null}
        />
      ) : (
        <div className="space-y-5">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                placeholder="Search team members..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm"
              />
            </div>
            <select
              value={designationFilter}
              onChange={(e) => {
                setDesignationFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm sm:w-auto"
            >
              {DESIGNATION_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="State code"
              value={stateCodeFilter}
              onChange={(e) => {
                setStateCodeFilter(e.target.value.toUpperCase());
                setPage(1);
              }}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm uppercase sm:w-28"
            />
            <select
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm sm:w-auto"
            >
              {ACTIVE_OPTIONS.map((opt) => (
                <option key={opt.label} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
            <select
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm sm:w-auto"
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>
          </div>

          {showCreate && (
            <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-semibold">Create Team Member</h2>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  createMutation.mutate(form);
                }}
                className="grid gap-4 sm:grid-cols-2"
              >
                <Input
                  label="Full Name *"
                  value={form.fullName}
                  onChange={(v) => setForm((p) => ({ ...p, fullName: v }))}
                  required
                />
                <Input
                  label="Email *"
                  type="email"
                  value={form.email}
                  onChange={(v) => setForm((p) => ({ ...p, email: v }))}
                  required
                />
                <Input
                  label="Mobile *"
                  value={form.mobile}
                  onChange={(v) => setForm((p) => ({ ...p, mobile: v }))}
                  required
                />
                <div>
                  <label className="mb-1 block text-sm font-medium text-muted-foreground">
                    Designation *
                  </label>
                  <select
                    value={form.designation}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        designation: e.target.value as typeof form.designation,
                      }))
                    }
                    className="w-full rounded-xl border border-border px-3 py-2.5 text-sm"
                  >
                    {allowedDesignations.map((d) => (
                      <option key={d} value={d}>
                        {TEAM_DESIGNATION_LABELS[d]}
                      </option>
                    ))}
                  </select>
                </div>
                <Input
                  label="State Code"
                  value={form.stateCode}
                  onChange={(v) =>
                    setForm((p) => ({ ...p, stateCode: v.toUpperCase() }))
                  }
                />
                <Input
                  label="Territory"
                  value={form.territory}
                  onChange={(v) => setForm((p) => ({ ...p, territory: v }))}
                />
                <Input
                  label="City"
                  value={form.city}
                  onChange={(v) => setForm((p) => ({ ...p, city: v }))}
                />
                <Input
                  label="PAN Card"
                  value={form.panCard}
                  onChange={(v) =>
                    setForm((p) => ({ ...p, panCard: v.toUpperCase() }))
                  }
                />
                <Input
                  label="Address"
                  value={form.address}
                  onChange={(v) => setForm((p) => ({ ...p, address: v }))}
                  className="sm:col-span-2"
                />
                <div className="flex gap-3 sm:col-span-2">
                  <button
                    type="submit"
                    disabled={createMutation.isPending}
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground"
                  >
                    {createMutation.isPending ? "Creating..." : "Create"}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowCreate(false)}
                    className="rounded-xl border border-border px-4 py-2.5 text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}

          {error && (
            <p className="text-sm text-destructive">
              {error instanceof Error ? error.message : "Failed to load teams"}
            </p>
          )}

          <ResponsiveRecordList
            isLoading={isLoading}
            isEmpty={!isLoading && teams.length === 0}
            loadingMessage="Loading teams..."
            emptyMessage="No team members found"
            table={
              <table className="w-full text-sm">
                <thead className="border-b border-border bg-muted/30">
                  <tr className="text-left text-muted-foreground">
                    <th className="px-4 py-3 font-medium">Member</th>
                    <th className="px-4 py-3 font-medium">Created by</th>
                    <th className="px-4 py-3 font-medium">Designation</th>
                    <th className="px-4 py-3 font-medium">Territory</th>
                    <th className="px-4 py-3 font-medium">Choice Connect</th>
                    <th className="px-4 py-3 font-medium">Password</th>
                    <th className="px-4 py-3 font-medium">Active</th>
                    <th className="px-4 py-3 font-medium">Joined</th>
                    <th className="px-4 py-3 font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {teams.map((member) => (
                    <tr
                      key={member._id}
                      className="border-b border-border/50 align-top"
                    >
                      <td className="px-4 py-3">
                        <Link
                          href={teamDetailHref(member._id)}
                          className="font-medium hover:underline"
                        >
                          {teamFullName(member)}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {member.email}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {member.mobile}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {createdByLabel(member)}
                      </td>
                      <td className="px-4 py-3">
                        {designationLabel(member.designation)}
                      </td>
                      <td className="px-4 py-3">
                        <div>{member.stateCode || "—"}</div>
                        <div className="text-xs text-muted-foreground">
                          {member.territory || member.city || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <ChoiceConnectStatusBadge
                          onboarded={member.choiceConnectProfile?.onboarded}
                          agentCode={member.choiceConnectProfile?.agentCode}
                        />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <code className="rounded bg-muted px-2 py-1 text-xs">
                            {visiblePasswords[member._id]
                              ? member.generatedPassword || "—"
                              : "••••••••"}
                          </code>
                          <button
                            type="button"
                            onClick={() =>
                              setVisiblePasswords((p) => ({
                                ...p,
                                [member._id]: !p[member._id],
                              }))
                            }
                            className="text-muted-foreground hover:text-foreground"
                          >
                            {visiblePasswords[member._id] ? (
                              <IconEyeOff className="h-4 w-4" />
                            ) : (
                              <IconEye className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => passwordMutation.mutate(member._id)}
                            className="text-muted-foreground hover:text-foreground"
                            title="Regenerate password"
                          >
                            <IconRefresh className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={member.isActive === false ? "false" : "true"}
                          disabled={statusMutation.isPending}
                          onChange={(e) =>
                            statusMutation.mutate({
                              id: member._id,
                              isActive: e.target.value === "true",
                            })
                          }
                          className="rounded-lg border border-border bg-background px-2 py-1 text-xs"
                        >
                          <option value="true">Active</option>
                          <option value="false">Inactive</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {member.createdAt
                          ? new Date(member.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                      <td className="px-4 py-3">
                        <DetailLink href={teamDetailHref(member._id)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
            cards={teams.map((member) => (
              <RecordCard key={member._id}>
                <RecordCardHeader
                  title={
                    <Link
                      href={teamDetailHref(member._id)}
                      className="hover:underline"
                    >
                      {teamFullName(member)}
                    </Link>
                  }
                  subtitle={`${member.email} · ${member.mobile}`}
                />
                <RecordCardFields>
                  <RecordCardField
                    label="Created by"
                    value={createdByLabel(member)}
                  />
                  <RecordCardField
                    label="Designation"
                    value={designationLabel(member.designation)}
                  />
                  <RecordCardField
                    label="Territory"
                    value={`${member.stateCode || "—"} · ${member.territory || member.city || "—"}`}
                  />
                  <RecordCardField
                    label="Choice Connect"
                    value={
                      <ChoiceConnectStatusBadge
                        onboarded={member.choiceConnectProfile?.onboarded}
                        agentCode={member.choiceConnectProfile?.agentCode}
                      />
                    }
                  />
                  <RecordCardField
                    label="Password"
                    value={
                      <span className="inline-flex items-center gap-2">
                        <code className="rounded bg-muted px-2 py-1 text-xs">
                          {visiblePasswords[member._id]
                            ? member.generatedPassword || "—"
                            : "••••••••"}
                        </code>
                        <button
                          type="button"
                          onClick={() =>
                            setVisiblePasswords((p) => ({
                              ...p,
                              [member._id]: !p[member._id],
                            }))
                          }
                        >
                          {visiblePasswords[member._id] ? (
                            <IconEyeOff className="h-4 w-4" />
                          ) : (
                            <IconEye className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => passwordMutation.mutate(member._id)}
                        >
                          <IconRefresh className="h-4 w-4" />
                        </button>
                      </span>
                    }
                  />
                  <RecordCardField
                    label="Joined"
                    value={
                      member.createdAt
                        ? new Date(member.createdAt).toLocaleDateString()
                        : "—"
                    }
                  />
                </RecordCardFields>
                <select
                  value={member.isActive === false ? "false" : "true"}
                  disabled={statusMutation.isPending}
                  onChange={(e) =>
                    statusMutation.mutate({
                      id: member._id,
                      isActive: e.target.value === "true",
                    })
                  }
                  className="mt-3 w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  <option value="true">Active</option>
                  <option value="false">Inactive</option>
                </select>
                <DetailLink
                  href={teamDetailHref(member._id)}
                  className="mt-3 w-full"
                />
              </RecordCard>
            ))}
          />

          {pagination && (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              limit={pagination.limit}
              onPageChange={setPage}
            />
          )}
        </div>
      )}
    </div>
  );
}

function Input({
  label,
  value,
  onChange,
  required,
  type = "text",
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  type?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <label className="mb-1 block text-sm font-medium text-muted-foreground">
        {label}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
      />
    </div>
  );
}
