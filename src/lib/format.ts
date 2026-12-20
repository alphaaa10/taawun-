export function formatInr(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatRelativeDays(isoDate: string, now: Date = new Date()): string {
  const diffMs = now.getTime() - new Date(isoDate).getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays <= 0) {
    const diffHours = Math.floor(diffMs / 3600000);
    if (diffHours <= 0) {
      const diffMins = Math.max(1, Math.floor(diffMs / 60000));
      return `${diffMins} min ago`;
    }
    return `${diffHours} ${diffHours === 1 ? "hour" : "hours"} ago`;
  }
  if (diffDays === 1) return "1 day ago";
  if (diffDays < 30) return `${diffDays} days ago`;
  const months = Math.floor(diffDays / 30);
  return `${months} ${months === 1 ? "month" : "months"} ago`;
}

export function daysUntil(isoDate: string, now: Date = new Date()): number {
  const diff = new Date(isoDate).getTime() - now.getTime();
  return Math.ceil(diff / 86400000);
}

export function getInitials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "T";
  if (words.length === 1) return (words[0] ?? "T").slice(0, 2).toUpperCase();
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase();
}

export function sanitizePhoneForTel(phone: string): string {
  return phone.replace(/[^\d+]/g, "");
}

export function buildWhatsappUrl(phone: string, text?: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) digits = `91${digits}`;
  const q = text ? `?text=${encodeURIComponent(text)}` : "";
  return `https://wa.me/${digits}${q}`;
}

export function buildUpiUrl(params: {
  pa: string;
  pn: string;
  am?: number;
  tn?: string;
}): string {
  const sp = new URLSearchParams();
  sp.set("pa", params.pa);
  sp.set("pn", params.pn);
  sp.set("cu", "INR");
  if (params.am && params.am > 0) sp.set("am", String(params.am));
  if (params.tn) sp.set("tn", params.tn);
  return `upi://pay?${sp.toString()}`;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 64);
}
