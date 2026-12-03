"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { IconCheck, IconUserPlus } from "@tabler/icons-react";
import { toast } from "sonner";

export function LeadAttributionTracker({
  onSaveLead,
  invalidateKeys,
}: {
  onSaveLead: (input: {
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
  }) => Promise<unknown>;
  invalidateKeys: unknown[][];
}) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      onSaveLead({
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim() || undefined,
      }),
    onSuccess: () => {
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setOpen(false);
      for (const key of invalidateKeys) {
        queryClient.invalidateQueries({ queryKey: key });
      }
      toast.success("Customer saved under your referral");
    },
    onError: (err: Error) => toast.error(err.message || "Failed to track customer"),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error("Customer name and mobile are required");
      return;
    }
    mutation.mutate();
  };

  return (
    <div className="rounded-xl border border-border bg-muted/30 px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Save customer details here so <strong>Referred by</strong> and your panel summary track the lead immediately.
        </p>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
        >
          <IconUserPlus className="h-3.5 w-3.5 text-primary" />
          {open ? "Close" : "Track Customer Lead"}
        </button>
      </div>

      {open && (
        <form
          onSubmit={handleSubmit}
          className="mt-3 grid gap-2.5 sm:grid-cols-4 sm:items-end"
        >
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Customer Name *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Full name"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Mobile *
            </label>
            <input
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="10-digit mobile"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Email (optional)
            </label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="customer@email.com"
              className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={mutation.isPending}
            className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground hover:opacity-95 disabled:opacity-60"
          >
            <IconCheck className="h-3.5 w-3.5" />
            {mutation.isPending ? "Saving..." : "Save & Track"}
          </button>
        </form>
      )}
    </div>
  );
}
