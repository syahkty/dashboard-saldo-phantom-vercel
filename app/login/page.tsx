"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Gagal masuk");
      router.push("/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="wrap">
      <div className="card center-card">
        <div className="login-brand">
          <span className="brand-mark">
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 2.5c-4.7 0-8 3.6-8 8.6v8.1c0 .9 1 1.4 1.8.9l1.7-1.2 1.8 1.3c.4.3 1 .3 1.4 0l1.3-1 1.3 1c.4.3 1 .3 1.4 0l1.8-1.3 1.7 1.2c.8.5 1.8 0 1.8-.9v-8.1c0-5-3.3-8.6-8-8.6Z"
                fill="currentColor"
                opacity="0.95"
              />
              <circle cx="9" cy="11" r="1.35" fill="#6c4cf1" />
              <circle cx="15" cy="11" r="1.35" fill="#6c4cf1" />
            </svg>
          </span>
          <h1>Masuk Admin</h1>
          <p className="muted">Masukkan kata sandi admin untuk mengelola daftar akun.</p>
        </div>
        {error && <div className="error-box">{error}</div>}
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="password">Kata sandi admin</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>
          <div className="form-actions">
            <button className="btn btn-primary btn-block" type="submit" disabled={busy}>
              {busy ? "Memeriksa…" : "Masuk"}
            </button>
            <Link className="btn btn-ghost btn-block" href="/">
              Kembali ke dashboard
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}
