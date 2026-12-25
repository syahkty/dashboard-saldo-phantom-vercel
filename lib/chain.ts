// Membaca saldo USDT BEP20 dari BNB Smart Chain lewat RPC publik,
// dan kurs USDT/IDR dari API publik Indodax. Semua dari sisi server.
const USDT_CONTRACT = "0x55d398326f99059fF775485246999027B3197955";
const DECIMALS = 18n;
const RPCS = [
  "https://bsc-dataseed.binance.org",
  "https://bsc-dataseed1.defibit.io",
  "https://bsc-dataseed1.ninicoin.io",
  "https://rpc.ankr.com/bsc",
];

function balanceOfData(address: string): string {
  // balanceOf(address) -> selector 0x70a08231 + alamat dipad 32 byte
  return "0x70a08231" + address.toLowerCase().replace(/^0x/, "").padStart(64, "0");
}

async function rpcCall(rpc: string, address: string): Promise<bigint> {
  const res = await fetch(rpc, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_call",
      params: [{ to: USDT_CONTRACT, data: balanceOfData(address) }, "latest"],
    }),
    signal: AbortSignal.timeout(10000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
  const json = await res.json();
  if (json.error) throw new Error(json.error.message || "RPC error");
  if (typeof json.result !== "string") throw new Error("Hasil RPC tidak valid");
  return BigInt(json.result);
}

export async function getUsdtBalance(address: string): Promise<number> {
  let lastError: Error | null = null;
  for (const rpc of RPCS) {
    try {
      const raw = await rpcCall(rpc, address);
      const whole = raw / 10n ** DECIMALS;
      const frac = raw % 10n ** DECIMALS;
      return Number(whole) + Number(frac) / 1e18;
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
    }
  }
  throw lastError ?? new Error("Semua RPC gagal");
}

export async function getUsdtIdrRate(): Promise<number | null> {
  try {
    const res = await fetch("https://indodax.com/api/usdt_idr/ticker", {
      signal: AbortSignal.timeout(8000),
      cache: "no-store",
      headers: { "user-agent": "dashboard-saldo-phantom/1.0" },
    });
    if (!res.ok) return null;
    const json = await res.json();
    const last = Number(json?.ticker?.last);
    return Number.isFinite(last) && last > 0 ? last : null;
  } catch {
    return null;
  }
}
