export interface CapturedWidgetLead {
  uuid?: string;
  customerName?: string;
  customerMobile?: string;
  customerEmail?: string;
}

function asObj(val: unknown): Record<string, unknown> | null {
  if (val && typeof val === "object" && !Array.isArray(val)) {
    return val as Record<string, unknown>;
  }
  if (typeof val === "string" && val.trim().startsWith("{")) {
    try {
      const parsed = JSON.parse(val);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }
  return null;
}

function pickStr(obj: Record<string, unknown>, ...keys: string[]): string | undefined {
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" && val.trim()) return val.trim();
  }
  return undefined;
}

export function extractWidgetLeadFromMessage(event: MessageEvent): CapturedWidgetLead | null {
  const origin = (event.origin || "").toLowerCase();
  const root = asObj(event.data);
  if (!root) return null;

  const isChoiceOrigin =
    origin.includes("choiceconnect") || origin.includes("choiceinsurance");
  const nested =
    asObj(root.data) ?? asObj(root.payload) ?? asObj(root.body) ?? root;

  const uuid =
    pickStr(nested, "uuid", "UUID", "lead_uuid", "enquiry_id", "enquiryId") ||
    pickStr(root, "uuid", "UUID", "lead_uuid", "enquiry_id", "enquiryId");
  const customerMobile =
    pickStr(
      nested,
      "customer_mobile",
      "customerMobile",
      "mobile",
      "mobile_number",
      "phone"
    ) ||
    pickStr(
      root,
      "customer_mobile",
      "customerMobile",
      "mobile",
      "mobile_number",
      "phone"
    );
  const customerEmail =
    pickStr(nested, "customer_email", "customerEmail", "email") ||
    pickStr(root, "customer_email", "customerEmail", "email");
  const customerName =
    pickStr(nested, "customer_name", "customerName", "name", "full_name") ||
    pickStr(root, "customer_name", "customerName", "name", "full_name");

  if (!isChoiceOrigin && !uuid) return null;
  if (!uuid && !customerMobile && !customerEmail) return null;

  return {
    uuid,
    customerName,
    customerMobile,
    customerEmail,
  };
}
