"use client";

import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { rupiah } from "@/lib/format";
import type { MenuItem } from "@/lib/types";

interface ItemSheetProps {
  item: MenuItem | null;
  onClose: () => void;
  onAdd: (item: MenuItem, qty: number, optionIds: string[], note?: string) => void;
}

export function ItemSheet({ item, onClose, onAdd }: ItemSheetProps) {
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");

  useEffect(() => {
    setSelected({});
    setQty(1);
    setNote("");
  }, [item?.id]);

  const options = useMemo(
    () =>
      item
        ? item.variants.flatMap((group) => group.options).filter((option) =>
            Object.values(selected).flat().includes(option.id),
          )
        : [],
    [item, selected],
  );

  const delta = options.reduce((sum, option) => sum + option.priceDelta, 0);
  const total = item ? (item.price + delta) * qty : 0;

  const missingRequired = item
    ? item.variants.some(
        (group) => group.required && (selected[group.id]?.length ?? 0) === 0,
      )
    : false;

  if (!item) return null;

  function toggleOption(groupId: string, optionId: string, maxSelect: number) {
    setSelected((current) => {
      const currentGroup = current[groupId] ?? [];
      if (maxSelect === 1) {
        return { ...current, [groupId]: [optionId] };
      }
      if (currentGroup.includes(optionId)) {
        return { ...current, [groupId]: currentGroup.filter((id) => id !== optionId) };
      }
      if (currentGroup.length >= maxSelect) return current;
      return { ...current, [groupId]: [...currentGroup, optionId] };
    });
  }

  function submit() {
    if (missingRequired) return;
    const optionIds = Object.values(selected).flat();
    onAdd(item!, qty, optionIds, note);
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]" onClick={onClose} />
      <div className="relative flex max-h-[92dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl bg-white shadow-float sm:rounded-3xl">
        <div className="relative">
          {item.photoUrl ? (
            <img
              src={item.photoUrl}
              alt={item.name}
              className="h-52 w-full object-cover sm:h-60"
            />
          ) : (
            <div
              className={`grid h-52 w-full place-items-center bg-gradient-to-br ${item.gradient} sm:h-60`}
            >
              <span className="text-7xl drop-shadow-sm">{item.emoji}</span>
            </div>
          )}
          <button
            onClick={onClose}
            className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink shadow-card"
            aria-label="Tutup"
          >
            <X size={18} />
          </button>
        </div>

        <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-4 pt-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-extrabold leading-tight">{item.name}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                {item.description}
              </p>
            </div>
            <p className="shrink-0 text-lg font-extrabold text-brand-600">
              {rupiah(item.price)}
            </p>
          </div>

          {item.labels.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {item.labels.map((label) => (
                <span key={label} className="badge border-brand-200 bg-brand-50 text-brand-700">
                  {label}
                </span>
              ))}
            </div>
          )}

          {item.variants.map((group) => (
            <section key={group.id} className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="text-sm font-bold">
                  {group.name}
                  {group.required && <span className="ml-1 text-brand-600">*</span>}
                </h3>
                <span className="text-[11px] text-ink-faint">
                  {group.required ? "Wajib" : "Opsional"}
                  {group.maxSelect > 1 ? ` · maks ${group.maxSelect}` : ""}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {group.options.map((option) => {
                  const active = (selected[group.id] ?? []).includes(option.id);
                  return (
                    <button
                      key={option.id}
                      onClick={() => toggleOption(group.id, option.id, group.maxSelect)}
                      className={`chip ${active ? "chip-active" : ""}`}
                    >
                      {option.name}
                      {option.priceDelta > 0 && (
                        <span className={active ? "text-white/80" : "text-ink-faint"}>
                          +{rupiah(option.priceDelta)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          <section className="mt-5">
            <h3 className="mb-2 text-sm font-bold">Catatan</h3>
            <textarea
              value={note}
              onChange={(event) => setNote(event.target.value)}
              rows={2}
              maxLength={160}
              placeholder="Contoh: tanpa bawang, sambal dipisah"
              className="input resize-none"
            />
          </section>
        </div>

        <div className="border-t border-black/5 bg-white px-5 py-3 safe-bottom">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 rounded-xl border border-black/10 p-1">
              <button
                onClick={() => setQty((value) => Math.max(1, value - 1))}
                className="grid h-10 w-10 place-items-center rounded-lg text-ink hover:bg-black/5"
                aria-label="Kurangi"
              >
                <Minus size={18} />
              </button>
              <span className="w-8 text-center text-sm font-bold">{qty}</span>
              <button
                onClick={() => setQty((value) => Math.min(99, value + 1))}
                className="grid h-10 w-10 place-items-center rounded-lg text-ink hover:bg-black/5"
                aria-label="Tambah"
              >
                <Plus size={18} />
              </button>
            </div>
            <button
              onClick={submit}
              disabled={missingRequired}
              className="btn-primary flex-1 py-3"
            >
              {missingRequired
                ? "Pilih varian dulu"
                : `Tambah · ${rupiah(total)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
