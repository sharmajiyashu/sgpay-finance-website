"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { IconSearch } from "@tabler/icons-react";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";
import { listUrl, unwrapList } from "@/sg-admin/lib/paginated-list";
import { ADMIN_API_PATHS } from "@/lib/config/env";
import { getUsers, updateUserActive } from "@/sg-admin/lib/services/userService";
import type { AppUser } from "@/sg-admin/lib/types/user";
import { Pagination } from "@/components/ui/Pagination";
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

function userLabel(user: AppUser): string {
  const name = [user.firstName, user.lastName].filter(Boolean).join(" ").trim();
  return name || user.name || user.email || user.mobile || "—";
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState("");

  const url = listUrl(ADMIN_API_PATHS.users, page, searchQuery, 20, {
    isActive: activeFilter || undefined,
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-users", page, searchQuery, activeFilter],
    queryFn: () => getUsers(url),
  });

  const { items: users, pagination } = unwrapList<AppUser>(
    data as Record<string, unknown> | undefined,
    "users"
  );

  const toggleMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      updateUserActive(id, isActive),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      toast.success("User updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleExportExcel = async () => {
    const allUsers = await fetchAllPaginatedPages<AppUser>({
      fetchPage: async (pageNum, limit) => {
        const exportUrl = listUrl(
          ADMIN_API_PATHS.users,
          pageNum,
          searchQuery,
          limit,
          { isActive: activeFilter || undefined }
        );
        const res = await getUsers(exportUrl);
        const unwrapped = unwrapList<AppUser>(
          res as unknown as Record<string, unknown>,
          "users"
        );
        return {
          items: unwrapped.items,
          totalPages: unwrapped.pagination?.totalPages ?? 1,
        };
      },
    });
    if (allUsers.length === 0) return 0;
    return exportRowsToExcel({
      filename: "users",
      sheetName: "Users",
      rows: allUsers,
      columns: [
        { header: "Name", value: (u) => userLabel(u) },
        { header: "Email", value: (u) => u.email ?? "" },
        {
          header: "Mobile",
          value: (u) =>
            u.mobile ? `+${u.extension ?? ""}${u.mobile}` : "",
        },
        { header: "Verified", value: (u) => Boolean(u.isVerified) },
        { header: "Status", value: (u) => (u.isActive !== false ? "Active" : "Inactive") },
        { header: "Joined", value: (u) => formatExcelDate(u.createdAt) },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Users</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage registered app users
          </p>
        </div>
        <ExportExcelButton onExport={handleExportExcel} />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <IconSearch className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            placeholder="Search by name, email, business..."
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-border bg-background py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        <select
          value={activeFilter}
          onChange={(e) => {
            setActiveFilter(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm sm:w-auto"
        >
          <option value="">All status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      {error && (
        <p className="text-sm text-destructive">
          {error instanceof Error ? error.message : "Failed to load users"}
        </p>
      )}

      <ResponsiveRecordList
        isLoading={isLoading}
        isEmpty={!isLoading && users.length === 0}
        loadingMessage="Loading users..."
        emptyMessage="No users found"
        table={
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr className="text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Mobile</th>
                <th className="px-4 py-3 font-medium">Verified</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id} className="border-b border-border/50">
                  <td className="px-4 py-3 font-medium">{userLabel(user)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{user.email ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {user.mobile ? `+${user.extension ?? ""}${user.mobile}` : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={twMerge(
                        "rounded-full px-2 py-0.5 text-xs font-medium",
                        user.isVerified
                          ? "bg-green-100 text-green-700"
                          : "bg-amber-100 text-amber-700"
                      )}
                    >
                      {user.isVerified ? "Yes" : "No"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      type="button"
                      disabled={toggleMutation.isPending}
                      onClick={() =>
                        toggleMutation.mutate({
                          id: user._id,
                          isActive: !user.isActive,
                        })
                      }
                      className={twMerge(
                        "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                        user.isActive !== false
                          ? "bg-green-100 text-green-700 hover:bg-green-200"
                          : "bg-red-100 text-red-700 hover:bg-red-200"
                      )}
                    >
                      {user.isActive !== false ? "Active" : "Inactive"}
                    </button>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {user.createdAt
                      ? new Date(user.createdAt).toLocaleDateString()
                      : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        }
        cards={users.map((user) => (
          <RecordCard key={user._id}>
            <RecordCardHeader
              title={userLabel(user)}
              subtitle={user.email ?? "—"}
              badge={
                <span
                  className={twMerge(
                    "rounded-full px-2 py-0.5 text-xs font-medium",
                    user.isVerified
                      ? "bg-green-100 text-green-700"
                      : "bg-amber-100 text-amber-700"
                  )}
                >
                  {user.isVerified ? "Verified" : "Unverified"}
                </span>
              }
            />
            <RecordCardFields>
              <RecordCardField
                label="Mobile"
                value={user.mobile ? `+${user.extension ?? ""}${user.mobile}` : "—"}
              />
              <RecordCardField
                label="Joined"
                value={user.createdAt ? new Date(user.createdAt).toLocaleDateString() : "—"}
              />
            </RecordCardFields>
            <button
              type="button"
              disabled={toggleMutation.isPending}
              onClick={() =>
                toggleMutation.mutate({
                  id: user._id,
                  isActive: !user.isActive,
                })
              }
              className={twMerge(
                "mt-3 w-full rounded-lg px-3 py-2 text-sm font-semibold",
                user.isActive !== false
                  ? "bg-green-100 text-green-700"
                  : "bg-red-100 text-red-700"
              )}
            >
              {user.isActive !== false ? "Active" : "Inactive"}
            </button>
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
  );
}
