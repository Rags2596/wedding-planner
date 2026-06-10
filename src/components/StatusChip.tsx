import { Badge } from "@/components/base/badges/badges";
import type { BadgeColors } from "@/components/base/badges/badge-types";

interface StatusChipProps {
  status: string;
}

const STATUS_MAP: Record<string, { color: BadgeColors; label: string }> = {
  paid: { color: "success", label: "Paid" },
  "deposit-paid": { color: "sky", label: "Deposit paid" },
  booked: { color: "success", label: "Booked" },
  "quote-received": { color: "warning", label: "Quote received" },
  negotiating: { color: "purple", label: "Negotiating" },
  inquiry: { color: "pink", label: "Inquiry sent" },
  delivered: { color: "success", label: "Delivered" },
  reserved: { color: "gray", label: "Reserved" },
  "not-started": { color: "error", label: "Not started" },
  shortlisted: { color: "pink", label: "Shortlisted" },
  visiting: { color: "sky", label: "Visiting" },
  considering: { color: "warning", label: "Considering" },
  yes: { color: "success", label: "Attending" },
  no: { color: "error", label: "Declined" },
  maybe: { color: "warning", label: "Maybe" },
  pending: { color: "purple", label: "Pending RSVP" },
  sent: { color: "success", label: "Thank-you sent" },
};

export function StatusChip({ status }: StatusChipProps) {
  const m = STATUS_MAP[status] ?? { color: "gray" as BadgeColors, label: status };
  return (
    <Badge type="pill-color" color={m.color} size="sm">
      {m.label}
    </Badge>
  );
}
