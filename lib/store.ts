import { SEED_ACCOUNTS } from "./seed";
import type { Account, CheckRecord } from "./types";

// Penyimpanan memakai Supabase (Postgres) lewat REST API dari sisi server.
// Service role key hanya dipakai di sini (server) dan tidak pernah dikirim
// ke browser. Bila env Supabase belum diatur, dashboard memakai 8 akun
// tercatat sebagai data baca-saja dan perubahan TIDAK disimpan.

export function supabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

async function supabaseFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const base = (process.env.SUPABASE_URL as string).replace(/\/$/, "");
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY as string;
  return fetch(`${base}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      ...(init.headers || {}),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
}

async function expectOk(res: Response, what: string): Promise<void> {
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`${what} gagal (HTTP ${res.status}) ${body.slice(0, 200)}`);
  }
}

export async function listAccounts(): Promise<Account[]> {
  if (!supabaseConfigured()) return SEED_ACCOUNTS;
  const res = await supabaseFetch("accounts?select=id,label,owner,address,sort_order&order=sort_order.asc,label.asc");
  await expectOk(res, "Mengambil daftar akun");
  return (await res.json()) as Account[];
}

export const NOT_CONFIGURED_MSG =
  "Supabase belum diatur (SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY), jadi perubahan belum bisa disimpan permanen. Ikuti README untuk menyambungkan Supabase.";

export async function createAccount(input: { label: string; owner: string; address: string }): Promise<Account> {
  if (!supabaseConfigured()) throw new Error(NOT_CONFIGURED_MSG);
  const res = await supabaseFetch("accounts", {
    method: "POST",
    headers: { prefer: "return=representation" },
    body: JSON.stringify({ ...input, sort_order: 999 }),
  });
  await expectOk(res, "Menambah akun");
  const rows = (await res.json()) as Account[];
  return rows[0];
}

export async function updateAccount(
  id: string,
  input: { label: string; owner: string; address: string }
): Promise<Account> {
  if (!supabaseConfigured()) throw new Error(NOT_CONFIGURED_MSG);
  const res = await supabaseFetch(`accounts?id=eq.${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: { prefer: "return=representation" },
    body: JSON.stringify(input),
  });
  await expectOk(res, "Mengubah akun");
  const rows = (await res.json()) as Account[];
  if (!rows[0]) throw new Error("Akun tidak ditemukan");
  return rows[0];
}

export async function deleteAccount(id: string): Promise<void> {
  if (!supabaseConfigured()) throw new Error(NOT_CONFIGURED_MSG);
  const res = await supabaseFetch(`accounts?id=eq.${encodeURIComponent(id)}`, { method: "DELETE" });
  await expectOk(res, "Menghapus akun");
}

export async function listChecks(limit = 20): Promise<CheckRecord[]> {
  if (!supabaseConfigured()) return [];
  const res = await supabaseFetch(
    `checks?select=id,checked_at,total_usdt,rate_idr,balances&order=checked_at.desc&limit=${limit}`
  );
  await expectOk(res, "Mengambil riwayat pengecekan");
  const rows = (await res.json()) as CheckRecord[];
  return rows.map((r) => ({
    ...r,
    total_usdt: Number(r.total_usdt),
    rate_idr: r.rate_idr === null ? null : Number(r.rate_idr),
  }));
}

export async function recordCheck(check: {
  totalUsdt: number;
  rateIdr: number | null;
  balances: CheckRecord["balances"];
}): Promise<CheckRecord> {
  const res = await supabaseFetch("checks", {
    method: "POST",
    headers: { prefer: "return=representation" },
    body: JSON.stringify({
      total_usdt: check.totalUsdt,
      rate_idr: check.rateIdr,
      balances: check.balances,
    }),
  });
  await expectOk(res, "Mencatat pengecekan");
  const rows = (await res.json()) as CheckRecord[];
  const row = rows[0];
  return { ...row, total_usdt: Number(row.total_usdt), rate_idr: row.rate_idr === null ? null : Number(row.rate_idr) };
}

export function validateAccountInput(body: unknown): { label: string; owner: string; address: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const label = String(b.label ?? "").trim();
  const owner = String(b.owner ?? "").trim();
  const address = String(b.address ?? "").trim();
  if (!label || label.length > 60) throw new Error("Label akun wajib diisi (maks 60 karakter).");
  if (!owner || owner.length > 60) throw new Error("Pemilik wajib diisi (maks 60 karakter).");
  if (!/^0x[0-9a-fA-F]{40}$/.test(address))
    throw new Error("Alamat publik tidak valid. Harus diawali 0x dan berisi 40 karakter heksadesimal.");
  return { label, owner, address };
}
