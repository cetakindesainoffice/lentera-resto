"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "Admin", email: "admin@lenteraresto.com", password: "lentera123" },
  { label: "Kasir", email: "kasir@lenteraresto.com", password: "kasir123" },
  { label: "Dapur", email: "dapur@lenteraresto.com", password: "dapur123" },
];

export function LoginForm({ next }: { next: string }) {
  const router = useRouter();
  const [email, setEmail] = useState("admin@lenteraresto.com");
  const [password, setPassword] = useState("lentera123");
  const [remember, setRemember] = useState(true);
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember, next }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Gagal masuk");
      }
      router.replace(payload.data.redirect ?? "/admin");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi kesalahan");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5">
      <div>
        <label className="label" htmlFor="email">
          Email
        </label>
        <div className="relative">
          <Mail
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="input pl-10"
            autoComplete="username"
            required
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="password">
          Password
        </label>
        <div className="relative">
          <Lock
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            id="password"
            type={show ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="input pl-10 pr-10"
            autoComplete="current-password"
            required
          />
          <button
            type="button"
            onClick={() => setShow((value) => !value)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-faint"
            aria-label={show ? "Sembunyikan" : "Tampilkan"}
          >
            {show ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
      </div>

      <label className="flex items-center gap-2 text-[13px] text-ink-soft">
        <input
          type="checkbox"
          checked={remember}
          onChange={(event) => setRemember(event.target.checked)}
          className="h-4 w-4 rounded border-black/20 accent-brand-500"
        />
        Ingat saya di perangkat ini
      </label>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-[12px] text-red-700">
          {error}
        </div>
      )}

      <button type="submit" disabled={loading} className="btn-primary w-full py-3">
        {loading ? (
          <>
            <Loader2 size={18} className="animate-spin" /> Masuk…
          </>
        ) : (
          "Masuk"
        )}
      </button>

      <div className="border-t border-black/5 pt-3">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-ink-faint">
          Isi cepat akun demo
        </p>
        <div className="grid grid-cols-3 gap-2">
          {DEMO_ACCOUNTS.map((account) => (
            <button
              key={account.label}
              type="button"
              onClick={() => {
                setEmail(account.email);
                setPassword(account.password);
                setError(null);
              }}
              className="rounded-lg border border-black/10 bg-stone-50 px-2 py-1.5 text-[11px] font-semibold text-ink-soft transition hover:border-brand-300 hover:text-brand-700"
            >
              {account.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-center text-[10px] leading-relaxed text-ink-faint">
          Admin · Kasir · Dapur — masing-masing punya akses halaman sendiri.
        </p>
      </div>
    </form>
  );
}
