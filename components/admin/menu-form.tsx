"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ImagePlus,
  Loader2,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { rupiah } from "@/lib/format";
import type { Category, MenuItem } from "@/lib/types";

const GRADIENTS = [
  { label: "Oranye", value: "from-orange-400 via-amber-400 to-yellow-300" },
  { label: "Merah", value: "from-red-400 via-orange-400 to-amber-300" },
  { label: "Kuning", value: "from-yellow-400 via-amber-300 to-orange-300" },
  { label: "Hijau", value: "from-teal-300 via-emerald-300 to-lime-200" },
  { label: "Cokelat", value: "from-stone-400 via-amber-500 to-orange-400" },
  { label: "Ungu", value: "from-fuchsia-400 via-purple-400 to-indigo-300" },
];

const LABEL_OPTIONS = ["Best Seller", "Pedas", "Baru", "Favorit", "Vegan"];

interface OptionDraft {
  name: string;
  priceDelta: number;
}

interface GroupDraft {
  name: string;
  required: boolean;
  maxSelect: number;
  options: OptionDraft[];
}

interface Draft {
  id?: string;
  categoryId: string;
  name: string;
  description: string;
  price: number;
  photoUrl: string | null;
  emoji: string;
  gradient: string;
  labels: string[];
  available: boolean;
  hasVariants: boolean;
  groups: GroupDraft[];
}

function emptyDraft(categories: Category[]): Draft {
  return {
    categoryId: categories[0]?.id ?? "",
    name: "",
    description: "",
    price: 0,
    photoUrl: null,
    emoji: "🍽️",
    gradient: GRADIENTS[0].value,
    labels: [],
    available: true,
    hasVariants: false,
    groups: [],
  };
}

function draftFromItem(item: MenuItem): Draft {
  return {
    id: item.id,
    categoryId: item.categoryId,
    name: item.name,
    description: item.description,
    price: item.price,
    photoUrl: item.photoUrl,
    emoji: item.emoji,
    gradient: item.gradient,
    labels: item.labels,
    available: item.available,
    hasVariants: item.hasVariants,
    groups: item.variants.map((group) => ({
      name: group.name,
      required: group.required,
      maxSelect: group.maxSelect,
      options: group.options.map((option) => ({
        name: option.name,
        priceDelta: option.priceDelta,
      })),
    })),
  };
}

export function MenuForm({
  categories,
  item,
  onClose,
  onSaved,
}: {
  categories: Category[];
  item: MenuItem | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
}) {
  const [draft, setDraft] = useState<Draft>(
    item ? draftFromItem(item) : emptyDraft(categories),
  );
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDraft(item ? draftFromItem(item) : emptyDraft(categories));
  }, [item, categories]);

  const preview = useMemo(
    () => (draft.price || 0) + Math.max(0, ...draft.groups.map((group) =>
      Math.max(0, ...group.options.map((option) => option.priceDelta)),
    )),
    [draft.price, draft.groups],
  );

  function patch(values: Partial<Draft>) {
    setDraft((current) => ({ ...current, ...values }));
  }

  function patchGroup(index: number, values: Partial<GroupDraft>) {
    setDraft((current) => ({
      ...current,
      groups: current.groups.map((group, i) => (i === index ? { ...group, ...values } : group)),
    }));
  }

  async function uploadPhoto(file: File) {
    setUploading(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", "menu");
      const response = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal unggah");
      patch({ photoUrl: payload.data.url });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal unggah foto");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function save() {
    setError(null);
    if (!draft.name.trim()) return setError("Nama menu wajib diisi");
    if (!draft.categoryId) return setError("Pilih kategori");
    if (draft.price < 0) return setError("Harga tidak valid");
    if (draft.hasVariants) {
      if (draft.groups.length === 0) return setError("Tambahkan minimal 1 grup varian");
      for (const group of draft.groups) {
        if (!group.name.trim()) return setError("Nama grup varian wajib diisi");
        if (group.options.filter((option) => option.name.trim()).length === 0) {
          return setError(`Grup "${group.name}" butuh minimal 1 opsi`);
        }
      }
    }

    setSaving(true);
    try {
      const body = {
        categoryId: draft.categoryId,
        name: draft.name,
        description: draft.description,
        price: draft.price,
        photoUrl: draft.photoUrl,
        emoji: draft.emoji,
        gradient: draft.gradient,
        labels: draft.labels,
        available: draft.available,
        hasVariants: draft.hasVariants,
        variants: draft.hasVariants
          ? draft.groups.map((group) => ({
              name: group.name,
              required: group.required,
              maxSelect: group.maxSelect,
              options: group.options
                .filter((option) => option.name.trim())
                .map((option) => ({
                  name: option.name,
                  priceDelta: Number(option.priceDelta) || 0,
                })),
            }))
          : [],
      };

      const response = await fetch(
        draft.id ? `/api/admin/menu/${draft.id}` : "/api/admin/menu",
        {
          method: draft.id ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
      );
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menyimpan");
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan");
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 sm:items-center sm:p-6">
      <div className="flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-float sm:rounded-3xl">
        <header className="flex items-center justify-between border-b border-black/5 px-5 py-3.5">
          <div>
            <h2 className="text-base font-extrabold">
              {draft.id ? "Edit Menu" : "Menu Baru"}
            </h2>
            <p className="text-[11px] text-ink-faint">
              Harga dasar dari {rupiah(draft.price)} · contoh total {rupiah(preview)}
            </p>
          </div>
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-full bg-stone-100 text-ink-soft"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </header>

        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-[1fr_1.4fr]">
            <div>
              <span className="label">Foto</span>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="relative grid h-32 w-full place-items-center overflow-hidden rounded-xl border border-dashed border-black/15 bg-stone-50"
              >
                {draft.photoUrl ? (
                  <img src={draft.photoUrl} alt="Foto menu" className="h-full w-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-1 text-[11px] text-ink-faint">
                    {uploading ? (
                      <Loader2 size={20} className="animate-spin" />
                    ) : (
                      <ImagePlus size={20} />
                    )}
                    Unggah foto
                  </span>
                )}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) uploadPhoto(file);
                }}
              />
              {draft.photoUrl && (
                <button
                  onClick={() => patch({ photoUrl: null })}
                  className="mt-1 text-[11px] font-semibold text-red-500"
                >
                  Hapus foto
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <label className="label" htmlFor="menu-name">
                  Nama Menu
                </label>
                <input
                  id="menu-name"
                  value={draft.name}
                  onChange={(event) => patch({ name: event.target.value })}
                  className="input"
                  placeholder="Contoh: Nasi Goreng Spesial"
                  maxLength={80}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="label" htmlFor="menu-category">
                    Kategori
                  </label>
                  <select
                    id="menu-category"
                    value={draft.categoryId}
                    onChange={(event) => patch({ categoryId: event.target.value })}
                    className="input"
                  >
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="menu-price">
                    Harga (Rp)
                  </label>
                  <input
                    id="menu-price"
                    type="number"
                    min={0}
                    step={500}
                    value={draft.price}
                    onChange={(event) => patch({ price: Number(event.target.value) })}
                    className="input"
                  />
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="menu-desc">
              Deskripsi
            </label>
            <textarea
              id="menu-desc"
              value={draft.description}
              onChange={(event) => patch({ description: event.target.value })}
              rows={2}
              className="input resize-none"
              placeholder="Deskripsi singkat yang menggugah selera"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="label">Emoji (bila tanpa foto)</span>
              <div className="flex items-center gap-2">
                <input
                  value={draft.emoji}
                  onChange={(event) => patch({ emoji: event.target.value.slice(0, 4) })}
                  className="input w-20 text-center text-xl"
                />
                <div className="flex flex-wrap gap-1">
                  {["🍛", "🍜", "🍗", "🧋", "☕", "🍰", "🥗", "🍤"].map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => patch({ emoji })}
                      className="grid h-8 w-8 place-items-center rounded-lg border border-black/10 text-lg hover:bg-stone-50"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <span className="label">Warna Latar</span>
              <div className="flex flex-wrap gap-1.5">
                {GRADIENTS.map((gradient) => (
                  <button
                    key={gradient.value}
                    type="button"
                    onClick={() => patch({ gradient: gradient.value })}
                    className={`h-8 w-8 rounded-lg bg-gradient-to-br ${gradient.value} ${
                      draft.gradient === gradient.value
                        ? "ring-2 ring-ink ring-offset-1"
                        : ""
                    }`}
                    aria-label={gradient.label}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <span className="label">Label</span>
            <div className="flex flex-wrap gap-1.5">
              {LABEL_OPTIONS.map((label) => {
                const active = draft.labels.includes(label);
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() =>
                      patch({
                        labels: active
                          ? draft.labels.filter((entry) => entry !== label)
                          : [...draft.labels, label].slice(0, 4),
                      })
                    }
                    className={`chip ${active ? "chip-active" : ""}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2.5">
            <div>
              <p className="text-[13px] font-semibold">Tersedia</p>
              <p className="text-[11px] text-ink-faint">
                Matikan bila bahan habis — pelanggan melihat label Habis.
              </p>
            </div>
            <button
              type="button"
              onClick={() => patch({ available: !draft.available })}
              className={`relative h-6 w-11 rounded-full transition ${
                draft.available ? "bg-emerald-500" : "bg-black/20"
              }`}
              aria-label="Toggle ketersediaan"
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                  draft.available ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </div>

          <div className="rounded-xl border border-black/10 p-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[13px] font-bold">Varian</p>
                <p className="text-[11px] text-ink-faint">
                  Level pedas, ukuran, atau tambahan berbayar.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  patch({
                    hasVariants: !draft.hasVariants,
                    groups: draft.hasVariants ? [] : draft.groups,
                  })
                }
                className={`relative h-6 w-11 rounded-full transition ${
                  draft.hasVariants ? "bg-brand-500" : "bg-black/20"
                }`}
                aria-label="Toggle varian"
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                    draft.hasVariants ? "left-[22px]" : "left-0.5"
                  }`}
                />
              </button>
            </div>

            {draft.hasVariants && (
              <div className="mt-3 space-y-3">
                {draft.groups.map((group, groupIndex) => (
                  <div key={groupIndex} className="rounded-xl bg-stone-50 p-3">
                    <div className="flex items-center gap-2">
                      <input
                        value={group.name}
                        onChange={(event) => patchGroup(groupIndex, { name: event.target.value })}
                        className="input flex-1 py-1.5 text-[13px]"
                        placeholder="Nama grup (mis. Level Pedas)"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          patch({
                            groups: draft.groups.filter((_, i) => i !== groupIndex),
                          })
                        }
                        className="grid h-8 w-8 place-items-center rounded-lg text-red-500 hover:bg-red-50"
                        aria-label="Hapus grup"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center gap-3 text-[12px]">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={group.required}
                          onChange={(event) =>
                            patchGroup(groupIndex, { required: event.target.checked })
                          }
                          className="h-4 w-4 accent-brand-500"
                        />
                        Wajib
                      </label>
                      <label className="flex items-center gap-1.5">
                        Maks pilih
                        <input
                          type="number"
                          min={1}
                          max={10}
                          value={group.maxSelect}
                          onChange={(event) =>
                            patchGroup(groupIndex, {
                              maxSelect: Math.max(1, Number(event.target.value)),
                            })
                          }
                          className="input w-16 px-2 py-1 text-center text-[12px]"
                        />
                      </label>
                    </div>

                    <div className="mt-2 space-y-1.5">
                      {group.options.map((option, optionIndex) => (
                        <div key={optionIndex} className="flex items-center gap-1.5">
                          <input
                            value={option.name}
                            onChange={(event) =>
                              patchGroup(groupIndex, {
                                options: group.options.map((entry, i) =>
                                  i === optionIndex
                                    ? { ...entry, name: event.target.value }
                                    : entry,
                                ),
                              })
                            }
                            className="input flex-1 py-1.5 text-[12px]"
                            placeholder="Nama opsi"
                          />
                          <div className="relative w-28">
                            <span className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[10px] text-ink-faint">
                              +Rp
                            </span>
                            <input
                              type="number"
                              min={0}
                              step={500}
                              value={option.priceDelta}
                              onChange={(event) =>
                                patchGroup(groupIndex, {
                                  options: group.options.map((entry, i) =>
                                    i === optionIndex
                                      ? { ...entry, priceDelta: Number(event.target.value) || 0 }
                                      : entry,
                                  ),
                                })
                              }
                              className="input py-1.5 pl-9 text-[12px]"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              patchGroup(groupIndex, {
                                options: group.options.filter((_, i) => i !== optionIndex),
                              })
                            }
                            className="grid h-7 w-7 place-items-center rounded-md text-ink-faint hover:text-red-500"
                            aria-label="Hapus opsi"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() =>
                          patchGroup(groupIndex, {
                            options: [...group.options, { name: "", priceDelta: 0 }],
                          })
                        }
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-brand-600"
                      >
                        <Plus size={13} /> Tambah opsi
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    patch({
                      groups: [
                        ...draft.groups,
                        { name: "", required: true, maxSelect: 1, options: [{ name: "", priceDelta: 0 }] },
                      ],
                    })
                  }
                  className="btn-ghost w-full border-dashed py-2 text-[12px]"
                >
                  <Plus size={14} /> Tambah Grup Varian
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-[12px] text-red-700">
              {error}
            </div>
          )}
        </div>

        <footer className="flex gap-2 border-t border-black/5 bg-white px-5 py-3 safe-bottom">
          <button onClick={onClose} className="btn-ghost flex-1">
            Batal
          </button>
          <button onClick={save} disabled={saving} className="btn-primary flex-[1.6]">
            {saving ? <Loader2 size={16} className="animate-spin" /> : null}
            {draft.id ? "Simpan Perubahan" : "Tambah Menu"}
          </button>
        </footer>
      </div>
    </div>
  );
}
