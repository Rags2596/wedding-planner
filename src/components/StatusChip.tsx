interface StatusChipProps {
  status: string;
}

const STATUS_MAP: Record<string, { cls: string; label: string }> = {
  paid: { cls: "chip-ok", label: "Paid" },
  "deposit-paid": { cls: "chip-sky", label: "Deposit paid" },
  booked: { cls: "chip-sage", label: "Booked" },
  "quote-received": { cls: "chip-butter", label: "Quote received" },
  negotiating: { cls: "chip-lavender", label: "Negotiating" },
  inquiry: { cls: "chip-blush", label: "Inquiry sent" },
  delivered: { cls: "chip-ok", label: "Delivered" },
  reserved: { cls: "", label: "Reserved" },
  "not-started": { cls: "chip-err", label: "Not started" },
  shortlisted: { cls: "chip-blush", label: "Shortlisted" },
  visiting: { cls: "chip-sky", label: "Visiting" },
  considering: { cls: "chip-butter", label: "Considering" },
  yes: { cls: "chip-ok", label: "Attending" },
  no: { cls: "chip-err", label: "Declined" },
  maybe: { cls: "chip-butter", label: "Maybe" },
  pending: { cls: "chip-lavender", label: "Pending RSVP" },
  sent: { cls: "chip-ok", label: "Thank-you sent" },
};

export function StatusChip({ status }: StatusChipProps) {
  const m = STATUS_MAP[status] ?? { cls: "", label: status };
  return <span className={`chip ${m.cls}`.trim()}>{m.label}</span>;
}
