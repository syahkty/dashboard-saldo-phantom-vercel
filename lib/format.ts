export function fmtUsdt(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toLocaleString("id-ID", { minimumFractionDigits: 6, maximumFractionDigits: 6 });
}

export function fmtUsdtShort(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return value.toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 6 });
}

export function fmtIdr(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "—";
  return "Rp" + Math.round(value).toLocaleString("id-ID");
}

export function fmtDelta(value: number | null | undefined): string | null {
  if (value === null || value === undefined || !Number.isFinite(value) || value === 0) return null;
  const sign = value > 0 ? "+" : "−";
  return `${sign}${fmtUsdtShort(Math.abs(value))} USDT`;
}

export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Makassar",
  }) + " WITA";
}

export function shortAddress(address: string): string {
  return address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}
