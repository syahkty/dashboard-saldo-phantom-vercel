"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { DashboardData } from "@/lib/types";
import { fmtDateTime, fmtDelta, fmtIdr, fmtUsdt, shortAddress } from "@/lib/format";

function Delta({
  current,
  prev,
  small = false,
}: {
  current: number | null;
  prev: number | null;
  small?: boolean;
}) {
  if (current === null || prev === null) return null;
  const diff = current - prev;
  const text = fmtDelta(diff);
  const cls = `delta${small ? " delta-sm" : ""}`;
  if (!text) return <span className={`${cls} delta-flat`}>Tidak berubah</span>;
  return (
    <span className={`${cls} ${diff > 0 ? "delta-up" : "delta-down"}`}>
      {diff > 0 ? "▲" : "▼"} {text}
    </span>
  );
}

function GhostMark({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2.5c-4.7 0-8 3.6-8 8.6v8.1c0 .9 1 1.4 1.8.9l1.7-1.2 1.8 1.3c.4.3 1 .3 1.4 0l1.3-1 1.3 1c.4.3 1 .3 1.4 0l1.8-1.3 1.7 1.2c.8.5 1.8 0 1.8-.9v-8.1c0-5-3.3-8.6-8-8.6Z"
        fill="currentColor"
        opacity="0.95"
      />
      <circle cx="9" cy="11" r="1.35" fill="#6c4cf1" />
      <circle cx="15" cy="11" r="1.35" fill="#6c4cf1" />
    </svg>
  );
}

interface ChartPoint {
  label: string;
  total: number;
}

// Titik tercatat sebelum Supabase terhubung (dari catatan saldo Mystyc),
// dipakai hanya untuk grafik awal; titik terakhir selalu saldo live saat ini.
const RECORDED_POINTS: ChartPoint[] = [
  { label: "24 Des", total: 2.137626 },
  { label: "25 Des", total: 3.217626 },
];

function BalanceChart({ data }: { data: DashboardData }) {
  const historyPoints: ChartPoint[] = [...data.history]
    .reverse()
    .map((h) => ({
      label: new Date(h.checked_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Makassar",
      }),
      total: h.total_usdt,
    }));

  const usingHistory = historyPoints.length >= 2;
  const points: ChartPoint[] = usingHistory
    ? historyPoints
    : [...RECORDED_POINTS, { label: "Sekarang", total: data.totalUsdt }];

  const W = 560;
  const H = 180;
  const PAD_X = 14;
  const PAD_TOP = 18;
  const PAD_BOTTOM = 14;
  const values = points.map((p) => p.total);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const lo = min - span * 0.18;
  const hi = max + span * 0.18;

  const x = (i: number) => PAD_X + (i * (W - PAD_X * 2)) / Math.max(points.length - 1, 1);
  const y = (v: number) => PAD_TOP + ((hi - v) / (hi - lo)) * (H - PAD_TOP - PAD_BOTTOM);

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.total).toFixed(1)}`).join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${H} L${x(0).toFixed(1)},${H} Z`;
  const last = points[points.length - 1];
  const first = points[0];

  return (
    <section className="card chart-card">
      <div className="chart-head">
        <span className="chart-title">Perkembangan saldo</span>
        <span className="chart-sub">
          {usingHistory ? "Dari riwayat pengecekan" : "Dari catatan terakhir + saldo live"}
        </span>
      </div>
      <svg className="chart-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Grafik perkembangan total saldo USDT">
        <defs>
          <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8a6bff" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#8a6bff" stopOpacity="0.02" />
          </linearGradient>
          <linearGradient id="chartLine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9a7bff" />
            <stop offset="100%" stopColor="#5638d6" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#chartFill)" />
        <path d={line} fill="none" stroke="url(#chartLine)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={x(i)}
            cy={y(p.total)}
            r={i === points.length - 1 ? 6 : 4}
            fill="#fff"
            stroke="#6c4cf1"
            strokeWidth="3"
          />
        ))}
      </svg>
      <div className="chart-labels">
        <span>
          {first.label} · {fmtUsdt(first.total)} USDT
        </span>
        <span>
          {last.label} · {fmtUsdt(last.total)} USDT
        </span>
      </div>
    </section>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal memuat dashboard");
      setData(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/refresh", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal mengecek saldo");
      setData(json);
      setMessage(
        json.recorded
          ? "Saldo sudah diperbarui dari blockchain dan tercatat di riwayat."
          : "Saldo sudah diperbarui dari blockchain. Riwayat belum tercatat karena Supabase belum terhubung."
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal mengecek saldo");
    } finally {
      setRefreshing(false);
    }
  }

  const rate = data?.rateIdr ?? null;

  return (
    <main className="wrap">
      <div className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <GhostMark />
          </span>
          <div>
            <h1>Dashboard Saldo Phantom</h1>
            <div className="subtitle">USDT BEP20 · BNB Smart Chain</div>
          </div>
        </div>
        <div className="topbar-actions">
          <Link className="btn btn-ghost btn-small" href="/admin">
            Admin
          </Link>
        </div>
      </div>

      {error && (
        <div className="error-box">
          {error}{" "}
          <button className="btn btn-small" onClick={load} style={{ marginLeft: 8 }}>
            Coba lagi
          </button>
        </div>
      )}
      {message && <div className="notice notice-success">{message}</div>}
      {loading && !data && <div className="card loading-card">Memuat saldo dari blockchain…</div>}

      {data && (
        <>
          {!data.supabaseConfigured && (
            <div className="notice">
              Database Supabase belum terhubung, jadi dashboard menampilkan 8 akun tercatat dan riwayat pengecekan
              belum tersimpan. Saldo tetap dibaca langsung dari blockchain. Lihat README untuk menyambungkan
              Supabase agar akun bisa dikelola dan riwayat tercatat.
            </div>
          )}

          <section className="card total-card">
            <div className="total-label">Total semua akun · {data.accounts.length} akun</div>
            <div className="total-usdt">
              {fmtUsdt(data.totalUsdt)} <span className="unit">USDT</span>
            </div>
            <div className="total-idr">{rate ? `≈ ${fmtIdr(data.totalUsdt * rate)}` : "Nilai rupiah tidak tersedia"}</div>
            {data.prevTotalUsdt !== null && (
              <div className="total-change">
                <Delta current={data.totalUsdt} prev={data.prevTotalUsdt} />
              </div>
            )}
            <div className="refresh-row">
              <button className="btn btn-primary" onClick={refresh} disabled={refreshing || loading}>
                <svg
                  className={refreshing ? "spin" : undefined}
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4"
                    stroke="currentColor"
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {refreshing ? "Mengecek…" : "Cek saldo sekarang"}
              </button>
            </div>
            <div className="total-meta">
              <span>Terakhir dicek: {fmtDateTime(data.checkedAt)}</span>
              {rate && <span>Kurs Indodax: 1 USDT = {fmtIdr(rate)}</span>}
            </div>
          </section>

          <BalanceChart data={data} />

          {data.owners.map((owner, ownerIdx) => (
            <section className="card" key={owner.owner}>
              <div className="owner-head">
                <div className="owner-id">
                  <span className={`avatar${ownerIdx % 2 === 1 ? " avatar-alt" : ""}`}>
                    {owner.owner.charAt(0).toUpperCase()}
                  </span>
                  <div>
                    <span className="owner-name">{owner.owner}</span>{" "}
                    <span className="owner-count">· {owner.accountCount} akun</span>
                    <div className="owner-sub">
                      <Delta current={owner.totalUsdt} prev={owner.prevTotalUsdt} small />
                    </div>
                  </div>
                </div>
                <div className="owner-total">
                  <div className="usdt">{fmtUsdt(owner.totalUsdt)} USDT</div>
                  {rate && <div className="idr">≈ {fmtIdr(owner.totalUsdt * rate)}</div>}
                </div>
              </div>
              {data.accounts
                .filter((a) => a.owner === owner.owner)
                .map((a) => (
                  <div className="account-row" key={a.id}>
                    <div className="account-id">
                      <span className="token-icon">₮</span>
                      <div>
                        <div className="account-label">
                          {a.label} <Delta current={a.balanceUsdt} prev={a.prevBalanceUsdt} small />
                        </div>
                        <div className="account-addr">{shortAddress(a.address)}</div>
                      </div>
                    </div>
                    <div className="account-balance">
                      {a.balanceUsdt === null ? (
                        <div className="usdt" style={{ color: "var(--red)" }}>Gagal dibaca</div>
                      ) : (
                        <>
                          <div className="usdt">{fmtUsdt(a.balanceUsdt)} USDT</div>
                          {rate && <div className="idr">≈ {fmtIdr(a.balanceUsdt * rate)}</div>}
                        </>
                      )}
                    </div>
                  </div>
                ))}
            </section>
          ))}

          <h2 className="section">Riwayat pengecekan</h2>
          <section className="card">
            {!data.supabaseConfigured ? (
              <p className="muted" style={{ margin: 0 }}>
                Riwayat pengecekan membutuhkan Supabase. Setelah Supabase terhubung, setiap kali tombol
                “Cek saldo sekarang” ditekan, hasilnya tercatat di sini.
              </p>
            ) : data.history.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                Belum ada pengecekan tercatat. Tekan “Cek saldo sekarang” untuk mencatat pengecekan pertama.
              </p>
            ) : (
              data.history.map((h, i) => {
                const prev = data.history[i + 1];
                return (
                  <details className="history-item" key={h.id}>
                    <summary className="history-row">
                      <div className="history-main">
                        <div className="history-when">{fmtDateTime(h.checked_at)}</div>
                        <div className="history-meta">
                          {h.rate_idr && <span>Kurs {fmtIdr(h.rate_idr)}</span>}
                          {prev ? (
                            <Delta current={h.total_usdt} prev={prev.total_usdt} small />
                          ) : (
                            <span className="delta delta-sm delta-flat">Pengecekan pertama</span>
                          )}
                        </div>
                      </div>
                      <div className="history-total">
                        <div className="usdt">{fmtUsdt(h.total_usdt)} USDT</div>
                        {h.rate_idr && <div className="idr">≈ {fmtIdr(h.total_usdt * h.rate_idr)}</div>}
                      </div>
                    </summary>
                    {h.balances && h.balances.length > 0 && (
                      <div className="history-detail">
                        {h.balances.map((b, j) => (
                          <div className="history-detail-row" key={j}>
                            <span className="who">
                              {b.label} · {b.owner}
                            </span>
                            <span className="amt">
                              {b.balanceUsdt === null ? "Gagal dibaca" : `${fmtUsdt(b.balanceUsdt)} USDT`}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </details>
                );
              })
            )}
          </section>

          <p className="footer-note">
            Saldo dibaca dari alamat publik di blockchain BNB Smart Chain. Dashboard ini hanya menampilkan
            saldo — tidak bisa mengirim atau memindahkan dana.
          </p>
        </>
      )}
    </main>
  );
}
