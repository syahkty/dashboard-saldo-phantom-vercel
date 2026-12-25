"use client";

import { type PointerEvent, useCallback, useEffect, useState } from "react";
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
  fullTime: string;
  total: number;
  ts: number;
}

type TimeRange = "24H" | "7D" | "30D" | "ALL";

// Titik tercatat sebelum Supabase terhubung (dari catatan saldo Mystyc),
// dipakai hanya untuk grafik awal; titik terakhir selalu saldo live saat ini.
const RECORDED_POINTS: ChartPoint[] = [
  { label: "24 Des", fullTime: "24 Des · Catatan awal", total: 2.137626, ts: 0 },
  { label: "25 Des", fullTime: "25 Des · Catatan awal", total: 3.217626, ts: 1 },
];

// Konversi deret titik menjadi kurva halus (Catmull-Rom -> Cubic Bezier) seperti grafik Phantom.
function buildSmoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  if (pts.length === 2) {
    const mx = ((pts[0].x + pts[1].x) / 2).toFixed(1);
    return `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)} C${mx},${pts[0].y.toFixed(1)} ${mx},${pts[1].y.toFixed(1)} ${pts[1].x.toFixed(1)},${pts[1].y.toFixed(1)}`;
  }

  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(i - 1, 0)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(i + 2, pts.length - 1)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

function BalanceChart({ data }: { data: DashboardData }) {
  const [range, setRange] = useState<TimeRange>("ALL");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const historyPoints: ChartPoint[] = [...data.history]
    .reverse()
    .map((h) => ({
      label: new Date(h.checked_at).toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
        timeZone: "Asia/Makassar",
      }),
      fullTime: fmtDateTime(h.checked_at),
      total: h.total_usdt,
      ts: new Date(h.checked_at).getTime(),
    }));

  const usingHistory = historyPoints.length >= 2;
  const allPoints: ChartPoint[] = usingHistory
    ? historyPoints
    : [
        ...RECORDED_POINTS,
        {
          label: "Sekarang",
          fullTime: fmtDateTime(data.checkedAt),
          total: data.totalUsdt,
          ts: new Date(data.checkedAt).getTime(),
        },
      ];

  let points = allPoints;
  if (usingHistory && range !== "ALL") {
    const now = allPoints[allPoints.length - 1].ts;
    const ms =
      range === "24H"
        ? 24 * 60 * 60 * 1000
        : range === "7D"
          ? 7 * 24 * 60 * 60 * 1000
          : 30 * 24 * 60 * 60 * 1000;
    const filtered = allPoints.filter((p) => p.ts >= now - ms);
    if (filtered.length >= 2) {
      points = filtered;
    } else if (allPoints.length >= 2) {
      points = allPoints.slice(-2);
    }
  }

  const W = 560;
  const H = 172;
  const PAD_X = 10;
  const PAD_TOP = 16;
  const PAD_BOTTOM = 16;
  const values = points.map((p) => p.total);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || Math.max(max * 0.05, 0.01);
  const lo = min - span * 0.16;
  const hi = max + span * 0.16;

  const getX = (i: number) => PAD_X + (i * (W - PAD_X * 2)) / Math.max(points.length - 1, 1);
  const getY = (v: number) => PAD_TOP + ((hi - v) / (hi - lo)) * (H - PAD_TOP - PAD_BOTTOM);

  const coords = points.map((p, i) => ({ x: getX(i), y: getY(p.total) }));
  const line = buildSmoothPath(coords);
  const area = `${line} L${coords[coords.length - 1].x.toFixed(1)},${H} L${coords[0].x.toFixed(1)},${H} Z`;

  const first = points[0];
  const last = points[points.length - 1];
  const activeIdx = hoverIdx !== null && hoverIdx < points.length ? hoverIdx : points.length - 1;
  const active = points[activeIdx];
  const activeCoord = coords[activeIdx];

  const diff = active.total - first.total;
  const pct = first.total > 0 ? (diff / first.total) * 100 : 0;
  const isUp = last.total >= first.total;
  const activeUp = diff >= 0;
  const strokeColor = isUp ? "#0a9d63" : "#d64545";
  const baselineY = getY(first.total);

  function handlePointer(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    let nearest = 0;
    let bestDist = Infinity;
    for (let i = 0; i < coords.length; i++) {
      const d = Math.abs(coords[i].x - relX);
      if (d < bestDist) {
        bestDist = d;
        nearest = i;
      }
    }
    setHoverIdx(nearest);
  }

  return (
    <section className="card chart-card phantom-chart-card">
      <div className="phantom-chart-top">
        <div>
          <div className="phantom-chart-val">{fmtUsdt(active.total)} USDT</div>
          <div className="phantom-chart-sub">
            <span className={`phantom-pill ${activeUp ? "up" : "down"}`}>
              {diff >= 0 ? "+" : ""}
              {fmtUsdt(diff)} ({diff >= 0 ? "+" : ""}
              {pct.toFixed(2)}%)
            </span>
            <span className="phantom-chart-time">{active.fullTime}</span>
          </div>
        </div>
        <div className="phantom-ranges" role="tablist" aria-label="Rentang waktu grafik">
          {(
            [
              ["24H", "24J"],
              ["7D", "7H"],
              ["30D", "30H"],
              ["ALL", "Semua"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={range === key}
              className={`phantom-range-btn${range === key ? " active" : ""}`}
              onClick={() => {
                setRange(key);
                setHoverIdx(null);
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <svg
        className="chart-svg phantom-chart-svg"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Grafik perkembangan total saldo USDT bergaya Phantom"
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onPointerLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id="phantomFillUp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0a9d63" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#0a9d63" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="phantomFillDown" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#d64545" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#d64545" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        <line
          x1={PAD_X}
          y1={baselineY}
          x2={W - PAD_X}
          y2={baselineY}
          stroke="#c9c4df"
          strokeWidth="1.2"
          strokeDasharray="4 4"
        />

        <path d={area} fill={isUp ? "url(#phantomFillUp)" : "url(#phantomFillDown)"} />
        <path d={line} fill="none" stroke={strokeColor} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

        {hoverIdx !== null && (
          <line
            x1={activeCoord.x}
            y1={PAD_TOP - 6}
            x2={activeCoord.x}
            y2={H - PAD_BOTTOM + 6}
            stroke={strokeColor}
            strokeOpacity="0.4"
            strokeWidth="1.5"
            strokeDasharray="3 3"
          />
        )}

        <circle cx={activeCoord.x} cy={activeCoord.y} r="9" fill={strokeColor} fillOpacity="0.18" />
        <circle cx={activeCoord.x} cy={activeCoord.y} r="4.5" fill={strokeColor} stroke="#fff" strokeWidth="2" />
      </svg>

      <div className="chart-labels">
        <span>{first.label}</span>
        <span>{usingHistory ? "Geser grafik untuk lihat titik" : "Catatan awal · Saldo live"}</span>
        <span>{last.label}</span>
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
