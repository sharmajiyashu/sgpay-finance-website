"use client";

import { useState } from "react";
import { IconFileSpreadsheet, IconLoader2 } from "@tabler/icons-react";
import { toast } from "sonner";
import { twMerge } from "tailwind-merge";

export function ExportExcelButton({
  onExport,
  label = "Export Excel",
  className,
  disabled,
}: {
  onExport: () => Promise<number>;
  label?: string;
  className?: string;
  disabled?: boolean;
}) {
  const [exporting, setExporting] = useState(false);

  const handleClick = async () => {
    if (exporting || disabled) return;
    setExporting(true);
    try {
      const count = await onExport();
      if (count > 0) {
        toast.success(`Exported ${count} ${count === 1 ? "row" : "rows"} to Excel`);
      } else {
        toast.info("No records match the current filters");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to export Excel");
    } finally {
      setExporting(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={exporting || disabled}
      className={twMerge(
        "inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-600/30 bg-emerald-50 px-3.5 py-2 text-sm font-medium text-emerald-800 shadow-2xs transition-colors hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
    >
      {exporting ? (
        <IconLoader2 className="h-4 w-4 animate-spin" />
      ) : (
        <IconFileSpreadsheet className="h-4 w-4" />
      )}
      <span>{exporting ? "Exporting..." : label}</span>
    </button>
  );
}
