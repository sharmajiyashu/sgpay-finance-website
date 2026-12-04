"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { IconRefresh } from "@tabler/icons-react";
import { Pagination } from "@/components/ui/Pagination";
import {
  RecordCard,
  RecordCardActions,
  RecordCardField,
  RecordCardFields,
  RecordCardHeader,
  ResponsiveRecordList,
} from "@/components/ui/ResponsiveRecordList";
import type {
  InsuranceRemoteEnquiry,
  InsuranceSummaryResponse,
} from "@/modules/insurance/types";
import { resolveReferredByName } from "@/lib/choiceConnect/types";
import { ExportExcelButton } from "@/components/ui/ExportExcelButton";
import {
  exportRowsToExcel,
  fetchAllPaginatedPages,
  formatExcelDate,
} from "@/lib/excelExport";

export interface InsuranceSummaryApiClient {
  getSummary: (params: Record<string, string | number | undefined>) => Promise<InsuranceSummaryResponse>;
}

interface InsuranceSummaryPanelProps {
  api: InsuranceSummaryApiClient;
  title?: string;
  queryScope?: string;
  /** Base path for Motor Apply page, e.g. /admin/insurance/motor */
  applyHref: string;
  showSourceFilter?: boolean;
}

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

const STATUS_FILTER_OPTIONS = [
  { value: "", label: "All statuses" },
  { value: "Pending", label: "Pending" },
  { value: "In Progress", label: "In Progress" },
  { value: "Issued", label: "Issued" },
  { value: "Policy Issued", label: "Policy Issued" },
  { value: "Rejected", label: "Rejected" },
  { value: "Draft", label: "Draft" },
];

function formatDate(value?: string): string {
  if (!value) return "—";
  try {
    return new Date(value).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return value;
  }
}

/** Choice docs: open widget with UUID from summary-report to continue journey. */
function resumeHref(applyHref: string, uuid: string, vehicleType?: string): string {
  const params = new URLSearchParams({
    uuid,
    lead_uuid: uuid,
  });
  if (vehicleType === "bike" || vehicleType === "car") {
    params.set("vehicleType", vehicleType);
    params.set("type", vehicleType);
  }
  return `${applyHref}?${params.toString()}`;
}

function pickResumeUuid(enquiry: InsuranceRemoteEnquiry): string {
  return (enquiry.uuid || enquiry.enquiryId || "").trim();
}

function referredSourceLabel(source?: string) {
  if (source === "admin") return "Admin Panel";
  if (source === "agent") return "Agent Panel";
  if (source === "website") return "Website";
  return undefined;
}

function RemoteRow({
  enquiry,
  applyHref,
}: {
  enquiry: InsuranceRemoteEnquiry;
  applyHref: string;
}) {
  const uuid = pickResumeUuid(enquiry);
  return (
    <tr className="border-b border-border/60 last:border-0">
      <td className="px-4 py-3 whitespace-nowrap">{formatDate(enquiry.createdAt)}</td>
      <td className="px-4 py-3">
        <div className="font-medium">{enquiry.customerName || "—"}</div>
        <div className="text-xs text-muted-foreground">
          {[enquiry.customerMobile, enquiry.customerEmail].filter(Boolean).join(" · ") || "—"}
        </div>
      </td>
      <td className="px-4 py-3">{enquiry.subService || enquiry.serviceType || "—"}</td>
      <td className="px-4 py-3">
        <div className="font-medium">{resolveReferredByName(enquiry) || "—"}</div>
        {enquiry.referredByRole ? (
          <div className="text-xs text-muted-foreground">{enquiry.referredByRole}</div>
        ) : null}
        {enquiry.referredBySource ? (
          <div className="text-xs text-muted-foreground">
            {referredSourceLabel(enquiry.referredBySource)}
          </div>
        ) : null}
      </td>
      <td className="px-4 py-3 capitalize">{enquiry.status ?? "—"}</td>
      <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{uuid || "—"}</td>
      <td className="px-4 py-3">
        {uuid ? (
          <Link
            href={resumeHref(applyHref, uuid)}
            className="inline-flex rounded-lg border border-primary/30 bg-primary/5 px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary/10"
          >
            Resume
          </Link>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )}
      </td>
    </tr>
  );
}

function RemoteCard({
  enquiry,
  applyHref,
}: {
  enquiry: InsuranceRemoteEnquiry;
  applyHref: string;
}) {
  const uuid = pickResumeUuid(enquiry);
  return (
    <RecordCard>
      <RecordCardHeader
        title={enquiry.customerName || "—"}
        subtitle={[enquiry.customerMobile, enquiry.customerEmail].filter(Boolean).join(" · ") || "—"}
        badge={
          <span className="inline-flex rounded-full bg-muted px-2.5 py-0.5 text-xs font-semibold capitalize">
            {enquiry.status ?? "—"}
          </span>
        }
      />
      <RecordCardFields>
        <RecordCardField label="Created" value={formatDate(enquiry.createdAt)} />
        <RecordCardField label="Service" value={enquiry.subService || enquiry.serviceType || "—"} />
        <RecordCardField
          label="Referred by"
          value={
            <span>
              {resolveReferredByName(enquiry) || "—"}
              {enquiry.referredBySource
                ? ` · ${referredSourceLabel(enquiry.referredBySource)}`
                : ""}
            </span>
          }
        />
        <RecordCardField label="UUID" value={uuid || "—"} />
      </RecordCardFields>
      {uuid ? (
        <RecordCardActions>
          <Link
            href={resumeHref(applyHref, uuid)}
            className="inline-flex w-full items-center justify-center rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm font-medium text-primary"
          >
            Resume
          </Link>
        </RecordCardActions>
      ) : null}
    </RecordCard>
  );
}

export function InsuranceSummaryPanel({
  api,
  title = "Motor Insurance Summary",
  queryScope = "insurance-summary",
  applyHref,
}: InsuranceSummaryPanelProps) {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [statusFilter, setStatusFilter] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: [
      "insurance-summary",
      queryScope,
      page,
      limit,
      statusFilter,
      fromDate,
      toDate,
    ],
    queryFn: () =>
      api.getSummary({
        page,
        limit,
        status: statusFilter || undefined,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
      }),
  });

  const remote = data?.remote;
  const remoteEnquiries = remote?.enquiries ?? [];
  const remotePagination = remote?.pagination;
  const remoteTotal =
    remotePagination?.total ?? remote?.overall.totalRecords ?? remoteEnquiries.length;
  const remoteTotalPages =
    remotePagination?.totalPages ?? Math.max(1, Math.ceil(remoteTotal / limit) || 1);

  const handleExportExcel = async () => {
    const allItems = await fetchAllPaginatedPages<InsuranceRemoteEnquiry>({
      pageSize: 100,
      fetchPage: async (pageNum, pageLimit) => {
        const res = await api.getSummary({
          page: pageNum,
          limit: pageLimit,
          status: statusFilter || undefined,
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
        });
        const items = res.remote?.enquiries ?? [];
        const total =
          res.remote?.pagination?.total ??
          res.remote?.overall.totalRecords ??
          items.length;
        const totalPages =
          res.remote?.pagination?.totalPages ??
          Math.max(1, Math.ceil(total / pageLimit) || 1);
        return { items, totalPages };
      },
    });
    if (allItems.length === 0) return 0;
    return exportRowsToExcel({
      filename: "motor-insurance-applications",
      sheetName: "Motor Insurance",
      rows: allItems,
      columns: [
        { header: "Created", value: (e) => formatExcelDate(e.createdAt) },
        { header: "Customer Name", value: (e) => e.customerName || "" },
        { header: "Mobile", value: (e) => e.customerMobile || "" },
        { header: "Email", value: (e) => e.customerEmail || "" },
        { header: "Service", value: (e) => e.subService || e.serviceType || "" },
        { header: "Referred By", value: (e) => resolveReferredByName(e) || "" },
        { header: "Referrer Role", value: (e) => e.referredByRole || "" },
        {
          header: "Source",
          value: (e) => referredSourceLabel(e.referredBySource) || "",
        },
        { header: "Status", value: (e) => e.status || "" },
        { header: "UUID", value: (e) => pickResumeUuid(e) },
        { header: "Enquiry ID", value: (e) => e.enquiryId || "" },
      ],
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">{title}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Motor insurance applications from the Choice Connect API. Resume continues
            the same enquiry. Admin / agent referrer is shown when available.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ExportExcelButton onExport={handleExportExcel} />
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm hover:bg-muted disabled:opacity-50"
          >
            <IconRefresh className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {!data?.authConfigured && data && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Choice Connect API credentials are not configured on SG-Backend.
        </div>
      )}

      {remote?.error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <p className="font-medium">Insurance summary-report failed</p>
          <p className="mt-1">{remote.error}</p>
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {STATUS_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value || "all"} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">From</label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">To</label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs text-muted-foreground">Page size</label>
          <select
            value={limit}
            onChange={(e) => {
              setLimit(Number(e.target.value));
              setPage(1);
            }}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {PAGE_SIZE_OPTIONS.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error instanceof Error ? error.message : "Failed to load insurance summary"}
        </div>
      )}

      {!error && (
        <div className="space-y-4">
          <ResponsiveRecordList
            isLoading={isLoading}
            isEmpty={!isLoading && remoteEnquiries.length === 0}
            loadingMessage="Loading insurance summary…"
            emptyMessage="No Choice Connect insurance enquiries found."
            table={
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Created</th>
                    <th className="px-4 py-3">Customer</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Referred by</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">UUID</th>
                    <th className="px-4 py-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {remoteEnquiries.map((enquiry, i) => (
                    <RemoteRow
                      key={`${enquiry.uuid || enquiry.enquiryId || i}`}
                      enquiry={enquiry}
                      applyHref={applyHref}
                    />
                  ))}
                </tbody>
              </table>
            }
            cards={remoteEnquiries.map((enquiry, i) => (
              <RemoteCard
                key={`${enquiry.uuid || enquiry.enquiryId || i}`}
                enquiry={enquiry}
                applyHref={applyHref}
              />
            ))}
          />
          {remoteTotalPages > 1 && (
            <Pagination
              page={page}
              totalPages={remoteTotalPages}
              onPageChange={setPage}
            />
          )}
        </div>
      )}
    </div>
  );
}
