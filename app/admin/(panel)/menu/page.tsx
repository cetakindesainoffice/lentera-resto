"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Pencil, Plus, Search, Trash2, UtensilsCrossed } from "lucide-react";
import { MenuForm } from "@/components/admin/menu-form";
import { rupiah } from "@/lib/format";
import type { Category, MenuItem } from "@/lib/types";

export default function AdminMenuPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("all");
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<MenuItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [categoriesResponse, itemsResponse] = await Promise.all([
        fetch("/api/admin/categories", { cache: "no-store" }),
        fetch("/api/admin/menu", { cache: "no-store" }),
      ]);
      const categoriesPayload = await categoriesResponse.json();
      const itemsPayload = await itemsResponse.json();
      if (categoriesResponse.ok) setCategories(categoriesPayload.data);
      if (itemsResponse.ok) setItems(itemsPayload.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      items.filter((item) => {
        const matchQuery = item.name.toLowerCase().includes(query.trim().toLowerCase());
        const matchCategory =
          filterCategory === "all" || item.categoryId === filterCategory;
        return matchQuery && matchCategory;
      }),
    [items, query, filterCategory],
  );

  async function toggleAvailable(item: MenuItem) {
    setBusyId(item.id);
    try {
      await fetch(`/api/admin/menu/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ available: !item.available }),
      });
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function remove(item: MenuItem) {
    setBusyId(item.id);
    try {
      await fetch(`/api/admin/menu/${item.id}`, { method: "DELETE" });
      setConfirmDelete(null);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Menu</h1>
          <p className="text-sm text-ink-soft">
            {items.length} menu · {items.filter((item) => !item.available).length} habis
          </p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
          className="btn-primary"
        >
          <Plus size={16} /> Tambah Menu
        </button>
      </header>

      <div className="card flex flex-wrap items-center gap-2 p-3">
        <div className="relative min-w-[180px] flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
          />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cari menu…"
            className="input py-2 pl-9"
          />
        </div>
        <select
          value={filterCategory}
          onChange={(event) => setFilterCategory(event.target.value)}
          className="input w-auto py-2"
        >
          <option value="all">Semua kategori</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="skeleton h-28 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card flex flex-col items-center gap-2 p-12 text-center">
          <UtensilsCrossed size={30} className="text-ink-faint" />
          <p className="text-sm font-bold">Belum ada menu</p>
          <p className="text-[13px] text-ink-soft">Tambahkan menu pertama untuk mulai berjualan.</p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => {
            const category = categories.find((entry) => entry.id === item.categoryId);
            return (
              <article key={item.id} className="card overflow-hidden">
                <div className="flex gap-3 p-3">
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl">
                    {item.photoUrl ? (
                      <img src={item.photoUrl} alt={item.name} className="h-full w-full object-cover" />
                    ) : (
                      <div
                        className={`grid h-full w-full place-items-center bg-gradient-to-br ${item.gradient} text-2xl`}
                      >
                        {item.emoji}
                      </div>
                    )}
                    {!item.available && (
                      <span className="absolute inset-0 grid place-items-center bg-ink/60 text-[9px] font-bold uppercase text-white">
                        Habis
                      </span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1">
                      <p className="truncate text-sm font-bold">{item.name}</p>
                    </div>
                    <p className="text-[11px] text-ink-faint">{category?.name ?? "-"}</p>
                    <p className="mt-0.5 text-sm font-extrabold text-brand-600">
                      {rupiah(item.price)}
                    </p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {item.hasVariants && (
                        <span className="badge border-indigo-200 bg-indigo-50 text-indigo-600">
                          {item.variants.length} varian
                        </span>
                      )}
                      {item.labels.slice(0, 2).map((label) => (
                        <span
                          key={label}
                          className="badge border-brand-200 bg-brand-50 text-brand-700"
                        >
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 border-t border-black/5 bg-stone-50/60 px-2 py-1.5">
                  <button
                    onClick={() => toggleAvailable(item)}
                    disabled={busyId === item.id}
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold ${
                      item.available ? "text-emerald-600" : "text-ink-faint"
                    }`}
                  >
                    {busyId === item.id ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <span
                        className={`h-2 w-2 rounded-full ${
                          item.available ? "bg-emerald-500" : "bg-black/20"
                        }`}
                      />
                    )}
                    {item.available ? "Tersedia" : "Habis"}
                  </button>
                  <span className="flex-1" />
                  <button
                    onClick={() => {
                      setEditing(item);
                      setFormOpen(true);
                    }}
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-soft hover:bg-white"
                    aria-label="Edit"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    onClick={() => setConfirmDelete(item)}
                    className="grid h-8 w-8 place-items-center rounded-lg text-red-500 hover:bg-red-50"
                    aria-label="Hapus"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {formOpen && (
        <MenuForm
          categories={categories}
          item={editing}
          onClose={() => setFormOpen(false)}
          onSaved={load}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-float">
            <h2 className="text-base font-extrabold">Hapus menu?</h2>
            <p className="mt-1 text-[13px] text-ink-soft">
              <b>{confirmDelete.name}</b> akan dihapus dari daftar. Riwayat pesanan lama tetap
              aman.
            </p>
            <div className="mt-4 flex gap-2">
              <button onClick={() => setConfirmDelete(null)} className="btn-ghost flex-1">
                Batal
              </button>
              <button
                onClick={() => remove(confirmDelete)}
                disabled={busyId === confirmDelete.id}
                className="btn-danger flex-1"
              >
                {busyId === confirmDelete.id ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Trash2 size={16} />
                )}
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
