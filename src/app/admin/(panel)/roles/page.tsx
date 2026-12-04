"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconSearch, IconShield } from "@tabler/icons-react";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";
import {
  getRoles,
  updateRole,
  type AdminRole,
} from "@/sg-admin/lib/services/roleService";
import { getAuthUser, type AuthUser } from "@/sg-admin/lib/api";
import { hasPermission } from "@/sg-admin/lib/permissions";
import { PanelTabs, type PanelTabItem } from "@/components/ui/PanelTabs";
import { ExportExcelButton } from "@/components/ui/ExportExcelButton";
import { exportRowsToExcel } from "@/lib/excelExport";

const ROLE_ORDER = ["SUPER_ADMIN", "STATE_HEAD", "ASM", "RM"];

function roleTabLabel(name: string): string {
  if (name === "SUPER_ADMIN") return "Super Admin";
  if (name === "STATE_HEAD") return "State Head";
  if (name === "ASM" || name === "RM") return name;
  return name.replace(/_/g, " ");
}

function featureDescriptionText(description: unknown): string {
  if (
    typeof description === "object" &&
    description !== null &&
    "en" in description
  ) {
    return String((description as { en: unknown }).en ?? "");
  }
  return typeof description === "string" ? description : "";
}

function countEnabledFeatures(role: AdminRole): { enabled: number; total: number } {
  let enabled = 0;
  let total = 0;
  for (const mod of role.permissions || []) {
    for (const feature of Object.values(mod.features || {})) {
      total += 1;
      if (feature.enabled) enabled += 1;
    }
  }
  return { enabled, total };
}

export default function AdminRolesPage() {
  return (
    <Suspense
      fallback={<p className="text-sm text-muted-foreground">Loading roles...</p>}
    >
      <AdminRolesPageInner />
    </Suspense>
  );
}

function AdminRolesPageInner() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const searchParams = useSearchParams();
  const roleParam = searchParams.get("role");

  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [selectedRoleKey, setSelectedRoleKey] = useState<string>("");
  const [moduleSearch, setModuleSearch] = useState("");

  useEffect(() => {
    queueMicrotask(() => setAuthUser(getAuthUser()));
  }, []);

  const canUpdate = authUser
    ? hasPermission("admin:roles:update", authUser)
    : false;

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-roles"],
    queryFn: getRoles,
  });

  const roles = useMemo(() => {
    const list = [...(data?.roles || [])];
    return list.sort((a, b) => {
      const ia = ROLE_ORDER.indexOf(a.name);
      const ib = ROLE_ORDER.indexOf(b.name);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.name.localeCompare(b.name);
    });
  }, [data?.roles]);

  const roleTabs: PanelTabItem<string>[] = useMemo(
    () =>
      roles.map((role) => {
        const key = role.name || role._id || role.id || "";
        return {
          id: key,
          label: roleTabLabel(role.name),
          icon: IconShield,
        };
      }),
    [roles]
  );

  const activeRole = useMemo(() => {
    if (roles.length === 0) return null;
    const candidate = selectedRoleKey || roleParam || "";
    return (
      roles.find(
        (r) => r.name === candidate || r._id === candidate || r.id === candidate
      ) ?? roles[0] ?? null
    );
  }, [roles, selectedRoleKey, roleParam]);

  const activeTabId = activeRole
    ? activeRole.name || activeRole._id || activeRole.id || ""
    : "";

  const handleTabChange = (nextRoleKey: string) => {
    setSelectedRoleKey(nextRoleKey);
    router.replace(`/admin/roles?role=${encodeURIComponent(nextRoleKey)}`, {
      scroll: false,
    });
  };

  const toggleFeatureMutation = useMutation({
    mutationFn: ({
      role,
      moduleIndex,
      featureKey,
      enabled,
    }: {
      role: AdminRole;
      moduleIndex: number;
      featureKey: string;
      enabled: boolean;
    }) => {
      const permissions = structuredClone(role.permissions || []);
      const targetModule = permissions[moduleIndex];
      if (!targetModule?.features?.[featureKey]) {
        throw new Error("Feature not found");
      }
      targetModule.features[featureKey].enabled = enabled;
      targetModule.enabled = Object.values(targetModule.features).some(
        (f) => f.enabled
      );
      return updateRole(role._id || role.id!, { permissions });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
      toast.success("Permission updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const toggleModuleMutation = useMutation({
    mutationFn: ({
      role,
      moduleIndex,
      enabled,
    }: {
      role: AdminRole;
      moduleIndex: number;
      enabled: boolean;
    }) => {
      const permissions = structuredClone(role.permissions || []);
      const targetModule = permissions[moduleIndex];
      if (!targetModule) {
        throw new Error("Module not found");
      }
      for (const key of Object.keys(targetModule.features || {})) {
        const feat = targetModule.features[key];
        if (feat) feat.enabled = enabled;
      }
      targetModule.enabled = enabled;
      return updateRole(role._id || role.id!, { permissions });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
      toast.success("Module permissions updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const isLocked =
    !activeRole ||
    activeRole.name === "SUPER_ADMIN" ||
    !canUpdate ||
    toggleFeatureMutation.isPending ||
    toggleModuleMutation.isPending;

  const filteredModules = useMemo(() => {
    if (!activeRole) return [];
    const modules = (activeRole.permissions || []).map((mod, index) => ({
      mod,
      index,
    }));
    const q = moduleSearch.trim().toLowerCase();
    if (!q) return modules;

    return modules.filter(({ mod }) => {
      if (mod.moduleName.toLowerCase().includes(q)) return true;
      return Object.entries(mod.features || {}).some(
        ([key, feat]) =>
          key.toLowerCase().includes(q) ||
          featureDescriptionText(feat.description).toLowerCase().includes(q)
      );
    });
  }, [activeRole, moduleSearch]);

  const counts = activeRole ? countEnabledFeatures(activeRole) : null;

  const handleExportExcel = async () => {
    if (!activeRole) return 0;
    const rows = (activeRole.permissions || []).flatMap((mod) =>
      Object.entries(mod.features || {}).map(([featureKey, feat]) => ({
        role: roleTabLabel(activeRole.name),
        module: mod.moduleName,
        moduleEnabled: mod.enabled,
        permissionKey: featureKey,
        description: featureDescriptionText(feat.description),
        enabled: Boolean(feat.enabled),
      }))
    );
    if (rows.length === 0) return 0;
    return exportRowsToExcel({
      filename: `role-permissions-${activeRole.name.toLowerCase()}`,
      sheetName: roleTabLabel(activeRole.name),
      rows,
      columns: [
        { header: "Role", value: (r) => r.role },
        { header: "Module", value: (r) => r.module },
        { header: "Module Enabled", value: (r) => r.moduleEnabled },
        { header: "Permission Key", value: (r) => r.permissionKey },
        { header: "Description", value: (r) => r.description },
        { header: "Enabled", value: (r) => r.enabled },
      ],
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Roles & Permissions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Select a role tab to view and manage its module permissions
          </p>
        </div>
        {activeRole && <ExportExcelButton onExport={handleExportExcel} />}
      </div>

      {error && (
        <p className="text-sm text-destructive">
          {error instanceof Error ? error.message : "Failed to load roles"}
        </p>
      )}

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Loading roles...</p>
      ) : roles.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          No roles found.
        </div>
      ) : (
        <>
          <PanelTabs
            tabs={roleTabs}
            activeTab={activeTabId}
            onChange={handleTabChange}
            ariaLabel="Admin roles"
          />

          {activeRole && (
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs">
              <div className="mb-4 flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-foreground">
                      {roleTabLabel(activeRole.name)}
                    </h2>
                    <span className="rounded bg-muted px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                      {activeRole.name}
                    </span>
                    <span
                      className={twMerge(
                        "rounded-full px-2.5 py-0.5 text-xs font-medium",
                        activeRole.isActive === false
                          ? "bg-muted text-muted-foreground"
                          : "bg-emerald-100 text-emerald-800"
                      )}
                    >
                      {activeRole.isActive === false ? "Inactive" : "Active"}
                    </span>
                    {counts && (
                      <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                        {counts.enabled}/{counts.total} enabled
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {activeRole.description || "No description"}
                  </p>
                  {activeRole.name === "SUPER_ADMIN" && (
                    <p className="mt-1 text-xs font-medium text-amber-700">
                      Super Admin has full system access; permissions cannot be disabled.
                    </p>
                  )}
                </div>

                <div className="relative w-full sm:w-64">
                  <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <input
                    type="search"
                    value={moduleSearch}
                    onChange={(e) => setModuleSearch(e.target.value)}
                    placeholder="Filter modules or permissions..."
                    className="w-full rounded-xl border border-border bg-background py-2 pl-9 pr-3 text-sm"
                  />
                </div>
              </div>

              {filteredModules.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No permission modules match your filter.
                </p>
              ) : (
                <div className="space-y-4">
                  {filteredModules.map(({ mod, index: moduleIndex }) => {
                    const featureEntries = Object.entries(mod.features || {});
                    const enabledInModule = featureEntries.filter(
                      ([, f]) => f.enabled
                    ).length;
                    const allEnabled =
                      featureEntries.length > 0 &&
                      enabledInModule === featureEntries.length;

                    return (
                      <div
                        key={mod.moduleName}
                        className="rounded-xl border border-border/70 p-4"
                      >
                        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <h3 className="text-sm font-semibold text-foreground">
                              {mod.moduleName}
                            </h3>
                            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              {enabledInModule}/{featureEntries.length}
                            </span>
                          </div>
                          {activeRole.name !== "SUPER_ADMIN" && canUpdate && (
                            <button
                              type="button"
                              disabled={
                                toggleModuleMutation.isPending ||
                                toggleFeatureMutation.isPending
                              }
                              onClick={() =>
                                toggleModuleMutation.mutate({
                                  role: activeRole,
                                  moduleIndex,
                                  enabled: !allEnabled,
                                })
                              }
                              className="cursor-pointer rounded-lg border border-border px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                            >
                              {allEnabled ? "Disable all" : "Enable all"}
                            </button>
                          )}
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                          {featureEntries.map(([featureKey, feature]) => (
                            <label
                              key={featureKey}
                              className={twMerge(
                                "flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors",
                                feature.enabled
                                  ? "border-primary/25 bg-primary/5"
                                  : "border-transparent bg-muted/35",
                                !isLocked &&
                                  "cursor-pointer hover:border-border hover:bg-muted/55"
                              )}
                            >
                              <input
                                type="checkbox"
                                className="mt-1"
                                checked={Boolean(feature.enabled)}
                                disabled={isLocked}
                                onChange={(e) =>
                                  toggleFeatureMutation.mutate({
                                    role: activeRole,
                                    moduleIndex,
                                    featureKey,
                                    enabled: e.target.checked,
                                  })
                                }
                              />
                              <span className="min-w-0">
                                <span className="block truncate font-medium text-foreground">
                                  {featureKey}
                                </span>
                                <span className="mt-0.5 block text-xs text-muted-foreground">
                                  {featureDescriptionText(feature.description)}
                                </span>
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
