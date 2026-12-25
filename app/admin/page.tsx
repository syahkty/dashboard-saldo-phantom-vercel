"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Account } from "@/lib/types";

interface FormState {
  label: string;
  owner: string;
  address: string;
}

const EMPTY: FormState = { label: "", owner: "", address: "" };

export default function AdminPage() {
  const router = useRouter();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [supabaseConfigured, setSupabaseConfigured] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const me = await fetch("/api/auth/me", { cache: "no-store" }).then((r) => r.json());
      if (!me.admin) {
        router.replace("/login");
        return;
      }
      setSupabaseConfigured(Boolean(me.supabaseConfigured));
      const res = await fetch("/api/accounts", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat akun");
      setAccounts(json.accounts);
      setSupabaseConfigured(Boolean(json.supabaseConfigured));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat halaman admin");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(editingId ? `/api/accounts/${encodeURIComponent(editingId)}` : "/api/accounts", {
        method: editingId ? "PUT" : "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan akun");
      setMessage(editingId ? "Akun berhasil diubah." : "Akun berhasil ditambahkan.");
      setForm(EMPTY);
      setEditingId(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan akun");
    } finally {
      setBusy(false);
    }
  }

  async function remove(account: Account) {
    if (!window.confirm(`Hapus ${account.label} (${account.owner}) dari dashboard? Saldo di wallet tidak terpengaruh.`)) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch(`/api/accounts/${encodeURIComponent(account.id)}`, { method: "DELETE" });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal menghapus akun");
      setMessage(`${account.label} berhasil dihapus dari dashboard.`);
      if (editingId === account.id) {
        setEditingId(null);
        setForm(EMPTY);
      }
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus akun");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  const canSave = supabaseConfigured === true;

  return (
    <main className="wrap">
      <div className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 2.5c-4.7 0-8 3.6-8 8.6v8.1c0 .9 1 1.4 1.8.9l1.7-1.2 1.8 1.3c.4.3 1 .3 1.4 0l1.3-1 1.3 1c.4.3 1 .3 1.4 0l1.8-1.3 1.7 1.2c.8.5 1.8 0 1.8-.9v-8.1c0-5-3.3-8.6-8-8.6Z"
                fill="currentColor"
                opacity="0.95"
              />
              <circle cx="9" cy="11" r="1.35" fill="#6c4cf1" />
              <circle cx="15" cy="11" r="1.35" fill="#6c4cf1" />
            </svg>
          </span>
          <div>
            <h1>Kelola Akun</h1>
            <div className="subtitle">Tambah, ubah, atau hapus akun Phantom</div>
          </div>
        </div>
        <div className="topbar-actions">
          <Link className="btn btn-ghost btn-small" href="/">
            Dashboard
          </Link>
          <button className="btn btn-ghost btn-small" onClick={logout}>
            Keluar
          </button>
        </div>
      </div>

      {error && <div className="error-box">{error}</div>}
      {message && (
        <div className="notice notice-success">
          {message}
        </div>
      )}
      {supabaseConfigured === false && (
        <div className="notice">
          <strong>Supabase belum terhubung.</strong> Daftar di bawah adalah 8 akun tercatat dan hanya bisa
          dilihat. Agar tambah/ubah/hapus akun tersimpan permanen, isi <code>SUPABASE_URL</code> dan{" "}
          <code>SUPABASE_SERVICE_ROLE_KEY</code> di Environment Variables Vercel, lalu deploy ulang.
          Langkah lengkapnya ada di README.
        </div>
      )}
      {loading && <div className="card loading-card">Memuat…</div>}

      {!loading && (
        <>
          <section className="card">
            <h2 className="card-title">{editingId ? "Ubah akun" : "Tambah akun"}</h2>
            <form onSubmit={submit}>
              <div className="field">
                <label htmlFor="label">Label akun</label>
                <input
                  id="label"
                  type="text"
                  placeholder="Contoh: Account 9"
                  value={form.label}
                  onChange={(e) => setForm({ ...form, label: e.target.value })}
                  required
                  maxLength={60}
                />
              </div>
              <div className="field">
                <label htmlFor="owner">Pemilik</label>
                <input
                  id="owner"
                  type="text"
                  placeholder="Contoh: sahril"
                  value={form.owner}
                  onChange={(e) => setForm({ ...form, owner: e.target.value })}
                  required
                  maxLength={60}
                />
              </div>
              <div className="field">
                <label htmlFor="address">Alamat publik USDT BEP20 (0x…)</label>
                <input
                  id="address"
                  type="text"
                  placeholder="0x…"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  required
                  pattern="0x[0-9a-fA-F]{40}"
                  title="Alamat harus diawali 0x dan berisi 40 karakter heksadesimal"
                />
                <p className="muted" style={{ margin: "6px 0 0" }}>
                  Hanya alamat publik. Jangan pernah memasukkan recovery phrase, private key, PIN, atau kata
                  sandi wallet ke mana pun.
                </p>
              </div>
              <div className="form-actions">
                <button className="btn btn-primary" type="submit" disabled={busy || !canSave}>
                  {busy ? "Menyimpan…" : editingId ? "Simpan perubahan" : "Tambah akun"}
                </button>
                {editingId && (
                  <button
                    className="btn btn-ghost"
                    type="button"
                    onClick={() => {
                      setEditingId(null);
                      setForm(EMPTY);
                    }}
                  >
                    Batal
                  </button>
                )}
              </div>
              {!canSave && (
                <p className="muted">Tombol simpan nonaktif sampai Supabase terhubung, supaya tidak ada perubahan yang hilang diam-diam.</p>
              )}
            </form>
          </section>

          <section className="card">
            <h2 className="card-title">Akun terpantau ({accounts.length})</h2>
            {accounts.length === 0 && <p className="muted">Belum ada akun.</p>}
            {accounts.map((a) => (
              <div className="admin-account" key={a.id}>
                <div className="admin-account-head">
                  <div>
                    <strong>{a.label}</strong> <span className="muted">· {a.owner}</span>
                    <div className="account-addr">{a.address}</div>
                  </div>
                  <div className="admin-actions">
                    <button
                      className="btn btn-ghost btn-small"
                      disabled={!canSave || busy}
                      onClick={() => {
                        setEditingId(a.id);
                        setForm({ label: a.label, owner: a.owner, address: a.address });
                        window.scrollTo({ top: 0, behavior: "smooth" });
                      }}
                    >
                      Ubah
                    </button>
                    <button className="btn btn-small btn-danger" disabled={!canSave || busy} onClick={() => remove(a)}>
                      Hapus
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </section>
        </>
      )}
    </main>
  );
}
