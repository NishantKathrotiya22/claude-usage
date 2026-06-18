/** Convert a possibly-BigInt token count to a safe JS number for display. */
export function toNum(v: bigint | number | null | undefined): number {
  if (v == null) return 0;
  return typeof v === "bigint" ? Number(v) : v;
}

/** Compact number formatting: 1234567 -> "1.2M". */
export function compact(n: number): string {
  return new Intl.NumberFormat("en", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

export function full(n: number): string {
  return new Intl.NumberFormat("en").format(n);
}

/** "5m ago", "2h ago", "3d ago". */
export function timeAgo(date: Date | string | null): string {
  if (!date) return "—";
  const d = typeof date === "string" ? new Date(date) : date;
  const secs = Math.floor((Date.now() - d.getTime()) / 1000);
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

/** A device is "active now" if seen within the last 15 minutes. */
export function isActiveNow(lastSeen: Date | string | null): boolean {
  if (!lastSeen) return false;
  const d = typeof lastSeen === "string" ? new Date(lastSeen) : lastSeen;
  return Date.now() - d.getTime() < 15 * 60 * 1000;
}
