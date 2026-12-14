"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { USER_ROLE_LABEL, formatDateTime, userRoleTone } from "@/lib/format";
import type { UserRole } from "@/lib/types";

interface UserRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

const ROLE_OPTIONS: UserRole[] = ["ADMIN", "KASIR", "DAPUR"];

const ROLE_DESCRIPTION: Record<UserRole, string> = {
  ADMIN: "Akses semua halaman & pengaturan",
  KASIR: "Hanya halaman kasir / verifikasi pembayaran",
  DAPUR: "Hanya halaman dapur (KDS)",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editing, setEditing] = useState<UserRow | "new" | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("KASIR");
  const [password, setPassword] = useState("");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/users", { cache: "no-store" });
      const payload = await response.json();
      if (response.ok) setUsers(payload.data);
      else setError(payload?.error?.message ?? "Gagal memuat pengguna");
    } catch {
      setError("Gagal memuat pengguna");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  function openCreate() {
    setEditing("new");
    setName("");
    setEmail("");
    setRole("KASIR");
    setPassword("");
    setActive(true);
    setFormError(null);
  }

  function openEdit(user: UserRow) {
    setEditing(user);
    setName(user.name);
    setEmail(user.email);
    setRole(user.role);
    setPassword("");
    setActive(user.active);
    setFormError(null);
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setFormError(null);

    try {
      const isNew = editing === "new";
      const body: Record<string, unknown> = {
        name,
        email,
        role,
        active,
      };
      if (password.trim()) body.password = password;

      const response = await fetch(
        isNew ? "/api/admin/users" : `/api/admin/users/${editing.id}`,
        {
          method: isNew ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Gagal menyimpan pengguna");
      }

      setEditing(null);
      setNotice(isNew ? "Pengguna ditambahkan" : "Perubahan disimpan");
      await load();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Gagal menyimpan pengguna");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(user: UserRow) {
    setBusyId(user.id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !user.active }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error?.message ?? "Gagal mengubah status");
      }
      setNotice(user.active ? "Pengguna dinonaktifkan" : "Pengguna diaktifkan");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status");
    } finally {
      setBusyId(null);
    }
  }

  const activeCount = users.filter((user) => user.active).length;

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Pengguna</h1>
          <p className="text-sm text-ink-soft">
            {activeCount} aktif dari {users.length} pengguna · role menentukan halaman yang bisa
            diakses
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="btn-ghost">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Muat Ulang
          </button>
          <button onClick={openCreate} className="btn-primary">
            <Plus size={16} /> Tambah Pengguna
          </button>
        </div>
      </header>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-[13px] text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-[13px] text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        {ROLE_OPTIONS.map((option) => (
          <div key={option} className="card p-3">
            <div className="flex items-center justify-between gap-2">
              <span className={`badge ${userRoleTone(option)}`}>{USER_ROLE_LABEL[option]}</span>
              <b className="text-lg">{users.filter((user) => user.role === option).length}</b>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-ink-faint">
              {ROLE_DESCRIPTION[option]}
            </p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 border-b border-black/5 p-4">
          <Users size={18} className="text-brand-600" />
          <h2 className="text-sm font-extrabold">Daftar Pengguna</h2>
        </div>

        {loading ? (
          <div className="space-y-2 p-4">
            <div className="skeleton h-14 w-full" />
            <div className="skeleton h-14 w-full" />
            <div className="skeleton h-14 w-full" />
          </div>
        ) : users.length === 0 ? (
          <div className="p-10 text-center text-sm text-ink-soft">Belum ada pengguna.</div>
        ) : (
          <ul className="divide-y divide-black/5">
            {users.map((user) => (
              <li key={user.id} className="p-4 transition hover:bg-stone-50/70">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-100 text-sm font-extrabold text-brand-700">
                    {user.name.charAt(0).toUpperCase()}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold">{user.name}</p>
                      <span className={`badge ${userRoleTone(user.role)}`}>
                        {USER_ROLE_LABEL[user.role]}
                      </span>
                      <span
                        className={`badge ${
                          user.active
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : "border-stone-200 bg-stone-100 text-stone-500"
                        }`}
                      >
                        {user.active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-ink-soft">
                      <Mail size={12} className="shrink-0" /> {user.email}
                    </p>
                    <p className="mt-0.5 text-[11px] text-ink-faint">
                      Login terakhir: {formatDateTime(user.lastLoginAt)}
                    </p>
                  </div>

                  <div className="flex w-full shrink-0 gap-2 sm:w-auto">
                    <button
                      onClick={() => toggleActive(user)}
                      disabled={busyId === user.id}
                      className={`btn-ghost flex-1 py-2 text-[12px] sm:flex-none ${
                        user.active ? "text-amber-700" : "text-emerald-700"
                      }`}
                    >
                      {busyId === user.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Power size={14} />
                      )}
                      {user.active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                    <button
                      onClick={() => openEdit(user)}
                      className="btn-ghost flex-1 py-2 text-[12px] sm:flex-none"
                    >
                      <Pencil size={14} /> Ubah
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 sm:items-center">
          <form
            onSubmit={save}
            className="max-h-[92dvh] w-full max-w-md overflow-auto rounded-2xl bg-white p-5 shadow-float animate-slideUp"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold">
                  {editing === "new" ? "Tambah Pengguna" : "Ubah Pengguna"}
                </h2>
                <p className="mt-0.5 text-[12px] text-ink-soft">
                  {editing === "new"
                    ? "Buat akun baru dengan role sesuai tugasnya."
                    : `Terakhir diperbarui ${formatDateTime(editing.updatedAt)}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="grid h-8 w-8 place-items-center rounded-lg text-ink-faint hover:bg-black/5"
                aria-label="Tutup"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="label" htmlFor="user-name">
                  Nama
                </label>
                <input
                  id="user-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="input"
                  placeholder="Nama pengguna"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="user-email">
                  Email
                </label>
                <input
                  id="user-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="input"
                  placeholder="nama@lenteraresto.com"
                  required
                />
              </div>
              <div>
                <label className="label" htmlFor="user-role">
                  Role
                </label>
                <select
                  id="user-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value as UserRole)}
                  className="input"
                >
                  {ROLE_OPTIONS.map((option) => (
                    <option key={option} value={option}>
                      {USER_ROLE_LABEL[option]}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11px] text-ink-faint">{ROLE_DESCRIPTION[role]}</p>
              </div>
              <div>
                <label className="label" htmlFor="user-password">
                  {editing === "new" ? "Password" : "Password baru (opsional)"}
                </label>
                <div className="relative">
                  <KeyRound
                    size={15}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
                  />
                  <input
                    id="user-password"
                    type="text"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className="input pl-9"
                    placeholder={editing === "new" ? "Minimal 6 karakter" : "Kosongkan jika tetap"}
                    required={editing === "new"}
                    minLength={password ? 6 : undefined}
                    autoComplete="new-password"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 rounded-xl border border-black/10 p-3 text-[13px]">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(event) => setActive(event.target.checked)}
                  className="h-4 w-4 rounded border-black/20 accent-brand-500"
                />
                <span className="flex items-center gap-1.5 font-semibold">
                  <ShieldCheck size={15} className="text-emerald-600" />
                  Akun aktif — bisa login
                </span>
              </label>
            </div>

            {formError && (
              <div className="mt-3 rounded-xl border border-red-200 bg-red-50 p-2.5 text-[12px] text-red-700">
                {formError}
              </div>
            )}

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="btn-ghost flex-1"
              >
                Batal
              </button>
              <button type="submit" disabled={saving} className="btn-primary flex-1">
                {saving ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Check size={16} />
                )}
                Simpan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
