"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Loader2, Pencil, Plus, Tags, Trash2, X } from "lucide-react";

interface CategoryRow {
  id: string;
  name: string;
  order: number;
  active: boolean;
  jumlah_item: number;
}

export default function AdminCategoriesPage() {
  const [rows, setRows] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/admin/categories", { cache: "no-store" });
      const payload = await response.json();
      if (response.ok) setRows(payload.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function create() {
    if (!name.trim()) return;
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menambah");
      setName("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah");
    } finally {
      setSaving(false);
    }
  }

  async function rename(id: string) {
    if (!editingName.trim()) return;
    setBusyId(id);
    try {
      await fetch(`/api/admin/categories/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editingName }),
      });
      setEditingId(null);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function toggle(row: CategoryRow) {
    setBusyId(row.id);
    try {
      await fetch(`/api/admin/categories/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !row.active }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function remove(row: CategoryRow) {
    setBusyId(row.id);
    setError(null);
    try {
      const response = await fetch(`/api/admin/categories/${row.id}`, { method: "DELETE" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menghapus");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <header>
        <h1 className="text-xl font-extrabold tracking-tight">Kategori</h1>
        <p className="text-sm text-ink-soft">Kelompokkan menu agar mudah dipindai pelanggan.</p>
      </header>

      <section className="card p-4">
        <label className="label" htmlFor="category-name">
          Kategori Baru
        </label>
        <div className="flex gap-2">
          <input
            id="category-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") create();
            }}
            placeholder="Contoh: Camilan"
            className="input"
            maxLength={50}
          />
          <button onClick={create} disabled={saving || !name.trim()} className="btn-primary shrink-0">
            {saving ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
            Tambah
          </button>
        </div>
        {error && (
          <p className="mt-2 rounded-lg bg-red-50 p-2 text-[12px] text-red-700">{error}</p>
        )}
      </section>

      {loading ? (
        <div className="space-y-2">
          <div className="skeleton h-14 w-full" />
          <div className="skeleton h-14 w-full" />
        </div>
      ) : rows.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-10 text-center">
          <Tags size={28} className="text-ink-faint" />
          <p className="text-sm font-bold">Belum ada kategori</p>
        </div>
      ) : (
        <div className="card divide-y divide-black/5">
          {rows.map((row) => (
            <div key={row.id} className="flex items-center gap-3 px-4 py-3">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  row.active ? "bg-emerald-500" : "bg-black/20"
                }`}
              />
              {editingId === row.id ? (
                <>
                  <input
                    value={editingName}
                    onChange={(event) => setEditingName(event.target.value)}
                    className="input flex-1 py-1.5"
                    autoFocus
                  />
                  <button
                    onClick={() => rename(row.id)}
                    disabled={busyId === row.id}
                    className="grid h-8 w-8 place-items-center rounded-lg bg-emerald-50 text-emerald-600"
                    aria-label="Simpan"
                  >
                    {busyId === row.id ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <Check size={14} />
                    )}
                  </button>
                  <button
                    onClick={() => setEditingId(null)}
                    className="grid h-8 w-8 place-items-center rounded-lg bg-stone-100 text-ink-soft"
                    aria-label="Batal"
                  >
                    <X size={14} />
                  </button>
                </>
              ) : (
                <>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{row.name}</p>
                    <p className="text-[11px] text-ink-faint">
                      {row.jumlah_item} item · urutan {row.order}
                    </p>
                  </div>
                  <button
                    onClick={() => toggle(row)}
                    disabled={busyId === row.id}
                    className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                      row.active ? "text-emerald-600" : "text-ink-faint"
                    }`}
                  >
                    {row.active ? "Aktif" : "Nonaktif"}
                  </button>
                  <button
                    onClick={() => {
                      setEditingId(row.id);
                      setEditingName(row.name);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-stone-100"
                    aria-label="Ubah nama"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => remove(row)}
                    disabled={busyId === row.id}
                    className="grid h-8 w-8 place-items-center rounded-lg text-red-500 hover:bg-red-50"
                    aria-label="Hapus"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
