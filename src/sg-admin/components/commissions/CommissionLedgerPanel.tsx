"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";
import { listUrl, unwrapList } from "@/sg-admin/lib/paginated-list";
import { ADMIN_API_PATHS } from "@/lib/config/env";
import {
  getCommissionLedger,
  updateLedgerStatus,
  type CommissionLedgerRow,
  type CommissionLedgerSummary,
} from "@/sg-admin/lib/services/commissionService";
import { COMMISSION_LEVEL_LABELS } from "@/sg-admin/lib/types/hierarchy";
import {
  COMMISSION_RULE_PRODUCTS,
  commissionSourceLabel,
  formatCommissionRate,
  formatProductLabel,
} from "@/lib/choiceConnect/types";
import { Pagination } from "@/components/ui/Pagination";
import {
  RecordCard,
  RecordCardField,
  RecordCardFields,
  RecordCardHeader,
  ResponsiveRecordList,
} from "@/components/ui/ResponsiveRecordList";
import { getAuthUser, type AuthUser } from "@/sg-admin/lib/api";
import { hasPermission } from "@/sg-admin/lib/permissions";
import { ExportExcelButton } from "@/components/ui/ExportExcelButton";
import {
  exportRowsToExcel,
  fetchAllPaginatedPages,
  formatExcelDate,
} from "@/lib/excelExport";

const CASCADE_ORDER = [
  "retailer",
  "distributor",
  "super_distributor",
  "rm",
  "asm",
  "state_head",
];

function personName(person?: {
  firstName?: string;
  lastName?: string;
  email?: string;
}): string {
  if (!person) return "—";
  return (
    [person.firstName, person.lastName].filter(Boolean).join(" ").trim() ||
    person.email ||
    "—"
  );
}

function money(value: number) {
  return `₹${Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function saleKey(row: CommissionLedgerRow) {
  return row.leadId?._id
    ? `lead:${row.leadId._id}`
    : row.enquiryId?._id
      ? `enquiry:${row.enquiryId._id}`
      : row._id;
}

function saleLabel(row: CommissionLedgerRow) {
  if (row.enquiryId) {
    return row.enquiryId.name || "Roar enquiry";
  }
  return row.leadId?.customerName || "Choice Connect sale";
}

function sourceLabel(row: CommissionLedgerRow) {
  return commissionSourceLabel({
    source: row.source,
    productType: row.productType || row.leadId?.productType,
    enquiryId: row.enquiryId,
  });
}

function statusClass(status: string) {
  if (status === "paid") return "bg-emerald-500/10 text-emerald-700";
  if (status === "approved") return "bg-sky-500/10 text-sky-700";
  return "bg-amber-500/10 text-amber-800";
}

export function CommissionLedgerPanel() {
  const queryClient = useQueryClient();
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState("");
  const [productFilter, setProductFilter] = useState("");

  useEffect(() => {
    queueMicrotask(() => setAuthUser(getAuthUser()));
  }, []);

  const canUpdate = authUser
    ? hasPermission("admin:commission:update", authUser)
    : false;

  const url = listUrl(ADMIN_API_PATHS.commissionLedger, page, "", 20, {
    status: statusFilter || undefined,
    productType: productFilter || undefined,
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["commission-ledger", page, statusFilter, productFilter],
    queryFn: () => getCommissionLedger(url),
  });

  const { items: ledger, pagination } = unwrapList<CommissionLedgerRow>(
    data as Record<string, unknown> | undefined,
    "ledger"
  );
  const summary = (data as { summary?: CommissionLedgerSummary } | undefined)
    ?.summary;

  const groups = useMemo(() => {
    const map = new Map<string, CommissionLedgerRow[]>();
    for (const row of ledger) {
      const key = saleKey(row);
      const list = map.get(key) ?? [];
      list.push(row);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([key, rows]) => ({
      key,
      rows: [...rows].sort(
        (a, b) =>
          CASCADE_ORDER.indexOf(a.level || "") -
          CASCADE_ORDER.indexOf(b.level || "")
      ),
    }));
  }, [ledger]);

  const statusMutation = useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: "pending" | "approved" | "paid";
    }) => updateLedgerStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commission-ledger"] });
      toast.success("Ledger status updated");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const handleExportExcel = async () => {
    const allRows = await fetchAllPaginatedPages<CommissionLedgerRow>({
      fetchPage: async (pageNum, limit) => {
        const exportUrl = listUrl(
          ADMIN_API_PATHS.commissionLedger,
          pageNum,
          "",
          limit,
          {
            status: statusFilter || undefined,
            productType: productFilter || undefined,
          }
        );
        const res = await getCommissionLedger(exportUrl);
        const unwrapped = unwrapList<CommissionLedgerRow>(
          res as unknown as Record<string, unknown>,
          "ledger"
        );
        return {
          items: unwrapped.items,
          totalPages: unwrapped.pagination?.totalPages ?? 1,
        };
      },
    });
    if (allRows.length === 0) return 0;
    return exportRowsToExcel({
      filename: "commission-ledger",
      sheetName: "Commission Ledger",
      rows: allRows,
      columns: [
        { header: "Sale / Customer", value: (r) => saleLabel(r) },
        {
          header: "Product",
          value: (r) =>
            r.productType ? formatProductLabel(r.productType) : "",
        },
        { header: "Source", value: (r) => sourceLabel(r) },
        { header: "Referred By", value: (r) => personName(r.fromUserId) },
        { header: "Beneficiary", value: (r) => personName(r.beneficiaryUserId) },
        {
          header: "Beneficiary Email",
          value: (r) => r.beneficiaryUserId?.email || "",
        },
        {
          header: "Level",
          value: (r) =>
            r.level ? COMMISSION_LEVEL_LABELS[r.level] || r.level : "",
        },
        { header: "Base Amount", value: (r) => r.amountBase ?? 0 },
        { header: "Rate", value: (r) => formatCommissionRate(r) },
        { header: "Commission Amount", value: (r) => r.commissionAmount ?? 0 },
        { header: "Status", value: (r) => r.status || "" },
        { header: "Date", value: (r) => formatExcelDate(r.createdAt) },
      ],
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Cascade entries for Credit Card, Roar Bank, and Motor Vehicle. Each role
          earns its own % or flat ₹ from the same sale.
        </p>
        <ExportExcelButton onExport={handleExportExcel} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <SummaryCard
          label="Entries"
          value={String(summary?.count ?? pagination?.total ?? 0)}
        />
        <SummaryCard
          label="Total commission"
          value={money(summary?.totalAmount ?? 0)}
        />
        <SummaryCard
          label="Pending"
          value={money(summary?.pendingAmount ?? 0)}
        />
        <SummaryCard label="Paid" value={money(summary?.paidAmount ?? 0)} />
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={productFilter}
          onChange={(e) => {
            setProductFilter(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm sm:w-auto"
        >
          <option value="">All products</option>
          {COMMISSION_RULE_PRODUCTS.map((product) => (
            <option key={product.value} value={product.value}>
              {product.label}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm sm:w-auto"
        >
          <option value="">All statuses</option>
          <option value="pending">Pending</option>
          <option value="approved">Approved</option>
          <option value="paid">Paid</option>
        </select>
      </div>

      {error && (
        <p className="text-sm text-destructive">
          {error instanceof Error ? error.message : "Failed to load ledger"}
        </p>
      )}

      <ResponsiveRecordList
        isLoading={isLoading}
        isEmpty={!isLoading && groups.length === 0}
        loadingMessage="Loading..."
        emptyMessage="No commission entries yet. Entries appear when a Credit Card sale is issued/approved, a Motor Vehicle policy is issued, or a Roar enquiry is marked resolved."
        table={
          <table className="w-full text-sm">
            <thead className="border-b border-border bg-muted/30">
              <tr className="text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Sale / cascade</th>
                <th className="px-4 py-3 font-medium">Beneficiary</th>
                <th className="px-4 py-3 font-medium">Level</th>
                <th className="px-4 py-3 font-medium">Base</th>
                <th className="px-4 py-3 font-medium">Rate</th>
                <th className="px-4 py-3 font-medium">Amount</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {groups.flatMap((group) => {
                const head = group.rows[0];
                if (!head) return [];
                const saleTotal = group.rows.reduce(
                  (sum, row) => sum + (row.commissionAmount || 0),
                  0
                );
                return [
                  <tr
                    key={`${group.key}-head`}
                    className="border-b border-border/40 bg-muted/20"
                  >
                    <td colSpan={8} className="px-4 py-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-foreground">
                            {saleLabel(head)}
                          </span>
                          <span className="ml-2 text-xs text-muted-foreground">
                            {sourceLabel(head)}
                            {head.productType
                              ? ` · ${formatProductLabel(head.productType)}`
                              : ""}
                            {" · referred by "}
                            {personName(head.fromUserId)}
                          </span>
                        </div>
                        <span className="text-xs font-medium text-muted-foreground">
                          Cascade total {money(saleTotal)}
                        </span>
                      </div>
                    </td>
                  </tr>,
                  ...group.rows.map((row) => (
                    <tr
                      key={row._id}
                      className="border-b border-border/50 align-top"
                    >
                      <td className="px-4 py-3 text-muted-foreground">
                        {personName(row.fromUserId)}
                      </td>
                      <td className="px-4 py-3">
                        {personName(row.beneficiaryUserId)}
                      </td>
                      <td className="px-4 py-3">
                        {row.level
                          ? COMMISSION_LEVEL_LABELS[row.level] || row.level
                          : "—"}
                      </td>
                      <td className="px-4 py-3">{money(row.amountBase)}</td>
                      <td className="px-4 py-3">{formatCommissionRate(row)}</td>
                      <td className="px-4 py-3 font-medium">
                        {money(row.commissionAmount)}
                      </td>
                      <td className="px-4 py-3">
                        {canUpdate ? (
                          <select
                            value={row.status}
                            disabled={statusMutation.isPending}
                            onChange={(e) => {
                              const next = e.target.value as
                                | "pending"
                                | "approved"
                                | "paid";
                              if (next === row.status) return;
                              statusMutation.mutate({ id: row._id, status: next });
                            }}
                            className={twMerge(
                              "rounded-lg border px-2 py-1 text-xs capitalize",
                              statusClass(row.status)
                            )}
                          >
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="paid">Paid</option>
                          </select>
                        ) : (
                          <span
                            className={twMerge(
                              "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
                              statusClass(row.status)
                            )}
                          >
                            {row.status}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {row.createdAt
                          ? new Date(row.createdAt).toLocaleDateString()
                          : "—"}
                      </td>
                    </tr>
                  )),
                ];
              })}
            </tbody>
          </table>
        }
        cards={groups.map((group) => {
          const head = group.rows[0];
          if (!head) return null;
          const saleTotal = group.rows.reduce(
            (sum, row) => sum + (row.commissionAmount || 0),
            0
          );
          return (
            <RecordCard key={group.key}>
              <RecordCardHeader
                title={saleLabel(head)}
                subtitle={`${sourceLabel(head)}${head.productType ? ` · ${formatProductLabel(head.productType)}` : ""} · referred by ${personName(head.fromUserId)}`}
                badge={
                  <span className="text-xs font-medium">{money(saleTotal)}</span>
                }
              />
              <div className="mt-3 space-y-3">
                {group.rows.map((row) => (
                  <div
                    key={row._id}
                    className="rounded-lg border border-border/70 bg-muted/20 p-3"
                  >
                    <RecordCardFields className="mt-0 border-0 pt-0">
                      <RecordCardField
                        label="From"
                        value={personName(row.fromUserId)}
                      />
                      <RecordCardField
                        label="Beneficiary"
                        value={personName(row.beneficiaryUserId)}
                      />
                      <RecordCardField
                        label="Level"
                        value={
                          row.level
                            ? COMMISSION_LEVEL_LABELS[row.level] || row.level
                            : "—"
                        }
                      />
                      <RecordCardField
                        label="Base"
                        value={money(row.amountBase)}
                      />
                      <RecordCardField
                        label="Rate"
                        value={formatCommissionRate(row)}
                      />
                      <RecordCardField
                        label="Amount"
                        value={money(row.commissionAmount)}
                      />
                      <RecordCardField
                        label="Date"
                        value={
                          row.createdAt
                            ? new Date(row.createdAt).toLocaleDateString()
                            : "—"
                        }
                      />
                    </RecordCardFields>
                    {canUpdate ? (
                      <select
                        value={row.status}
                        disabled={statusMutation.isPending}
                        onChange={(e) => {
                          const next = e.target.value as
                            | "pending"
                            | "approved"
                            | "paid";
                          if (next === row.status) return;
                          statusMutation.mutate({ id: row._id, status: next });
                        }}
                        className={twMerge(
                          "mt-2 w-full rounded-lg border px-3 py-2 text-sm capitalize",
                          statusClass(row.status)
                        )}
                      >
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="paid">Paid</option>
                      </select>
                    ) : (
                      <span
                        className={twMerge(
                          "mt-2 inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize",
                          statusClass(row.status)
                        )}
                      >
                        {row.status}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </RecordCard>
          );
        })}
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

function SummaryCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-bold text-foreground">{value}</p>
    </div>
  );
}
