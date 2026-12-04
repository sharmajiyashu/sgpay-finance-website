"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { uploadKycDocuments } from "@/sg-agent/lib/services/agentProfileService";

type UploadedDocRef = { url?: string; mimetype?: string } | string | null | undefined;

interface KycDocumentUploadSectionProps {
  kycStatus?: string;
  kycReviewNote?: string;
  panCard?: string;
  aadhaarCardNumber?: string;
  panCardFile?: UploadedDocRef;
  aadhaarFrontFile?: UploadedDocRef;
  aadhaarBackFile?: UploadedDocRef;
  bankPassbookFile?: UploadedDocRef;
}

function docUrl(value: UploadedDocRef): string | null {
  if (!value) return null;
  if (typeof value === "string") return value;
  return value.url || null;
}

export function KycDocumentUploadSection({
  kycStatus = "pending",
  kycReviewNote,
  panCard = "",
  aadhaarCardNumber = "",
  panCardFile,
  aadhaarFrontFile,
  aadhaarBackFile,
  bankPassbookFile,
}: KycDocumentUploadSectionProps) {
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    panCard,
    aadhaarCardNumber,
  });

  const [files, setFiles] = useState<{
    panCardFile?: File;
    aadhaarFrontFile?: File;
    aadhaarBackFile?: File;
    bankPassbookFile?: File;
  }>({});
  const [fileResetKey, setFileResetKey] = useState(0);

  const uploadMutation = useMutation({
    mutationFn: uploadKycDocuments,
    onSuccess: () => {
      setFiles({});
      setFileResetKey((k) => k + 1);
      queryClient.invalidateQueries({ queryKey: ["agent-profile"] });
      toast.success("KYC documents uploaded successfully! Sent for verification.");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const statusColor =
    kycStatus === "approved"
      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30"
      : kycStatus === "submitted"
      ? "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30"
      : kycStatus === "rejected"
      ? "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/30"
      : "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30";

  return (
    <div className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">KYC Documents Verification</h2>
          <p className="text-xs text-muted-foreground">
            Upload PAN Card, Aadhaar Card (Front & Back), and Bank Passbook for mandatory KYC.
          </p>
        </div>
        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wider ${statusColor}`}
        >
          KYC Status: {kycStatus}
        </span>
      </div>
      {kycStatus === "rejected" && kycReviewNote ? (
        <p className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-800">
          Review note: {kycReviewNote}
        </p>
      ) : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          const hasAnyFile = Boolean(
            files.panCardFile ||
              files.aadhaarFrontFile ||
              files.aadhaarBackFile ||
              files.bankPassbookFile
          );
          if (!hasAnyFile && !form.panCard.trim() && !form.aadhaarCardNumber.trim()) {
            toast.error("Please select KYC document(s) or enter PAN / Aadhaar number");
            return;
          }
          uploadMutation.mutate({
            panCard: form.panCard.trim(),
            aadhaarCardNumber: form.aadhaarCardNumber.trim(),
            ...files,
          });
        }}
        className="mt-6 space-y-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">
              PAN Card Number
            </label>
            <input
              type="text"
              value={form.panCard}
              onChange={(e) => setForm((p) => ({ ...p, panCard: e.target.value.toUpperCase() }))}
              placeholder="ABCDE1234F"
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm uppercase"
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">
              Aadhaar Card Number
            </label>
            <input
              type="text"
              value={form.aadhaarCardNumber}
              onChange={(e) => setForm((p) => ({ ...p, aadhaarCardNumber: e.target.value }))}
              placeholder="1234 5678 9012"
              className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <FileInputCard
            key={`pan-${fileResetKey}`}
            label="PAN Card Copy"
            file={files.panCardFile}
            existingUrl={docUrl(panCardFile)}
            onChange={(file) => setFiles((p) => ({ ...p, panCardFile: file }))}
          />
          <FileInputCard
            key={`af-${fileResetKey}`}
            label="Aadhaar Front Copy"
            file={files.aadhaarFrontFile}
            existingUrl={docUrl(aadhaarFrontFile)}
            onChange={(file) => setFiles((p) => ({ ...p, aadhaarFrontFile: file }))}
          />
          <FileInputCard
            key={`ab-${fileResetKey}`}
            label="Aadhaar Back Copy"
            file={files.aadhaarBackFile}
            existingUrl={docUrl(aadhaarBackFile)}
            onChange={(file) => setFiles((p) => ({ ...p, aadhaarBackFile: file }))}
          />
          <FileInputCard
            key={`bp-${fileResetKey}`}
            label="Bank Passbook / Cheque"
            file={files.bankPassbookFile}
            existingUrl={docUrl(bankPassbookFile)}
            onChange={(file) => setFiles((p) => ({ ...p, bankPassbookFile: file }))}
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={uploadMutation.isPending}
            className="rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {uploadMutation.isPending ? "Uploading KYC..." : "Submit KYC Documents"}
          </button>
        </div>
      </form>
    </div>
  );
}

function FileInputCard({
  label,
  file,
  existingUrl,
  onChange,
}: {
  label: string;
  file?: File;
  existingUrl?: string | null;
  onChange: (file?: File) => void;
}) {
  return (
    <div className="rounded-xl border border-dashed border-border bg-muted/20 p-4 text-center">
      <p className="text-xs font-semibold text-foreground">{label}</p>
      {existingUrl ? (
        <a
          href={existingUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-1 inline-block text-[11px] font-medium text-primary hover:underline"
        >
          Uploaded · View
        </a>
      ) : null}
      <input
        type="file"
        accept="image/*,application/pdf"
        className="mt-2 w-full text-xs text-muted-foreground file:mr-2 file:rounded-lg file:border-0 file:bg-muted file:px-2.5 file:py-1 file:text-xs file:font-medium hover:file:bg-muted/80"
        onChange={(e) => onChange(e.target.files?.[0])}
      />
      {file && <p className="mt-1 truncate text-[10px] font-medium text-emerald-600">{file.name}</p>}
    </div>
  );
}
