export function formatPKR(amount: number, options?: { compact?: boolean }): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  if (options?.compact && Math.abs(safeAmount) >= 100000) {
    const abs = Math.abs(safeAmount);
    const sign = safeAmount < 0 ? "-" : "";
    if (abs >= 10000000) {
      return `${sign}Rs. ${(abs / 10000000).toFixed(2)} Cr`;
    }
    return `${sign}Rs. ${(abs / 100000).toFixed(2)} Lac`;
  }

  const formatted = new Intl.NumberFormat("en-PK", {
    maximumFractionDigits: 0,
  }).format(Math.round(safeAmount));

  return `Rs. ${formatted}`;
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return "—";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

export function formatDateTime(dateString: string | null | undefined): string {
  if (!dateString) return "—";
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return new Intl.DateTimeFormat("en-PK", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }).format(parsed);
}

export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return "No phone";
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("92") && digits.length === 12) {
    return `+92 ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  return phone;
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
