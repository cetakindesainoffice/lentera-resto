"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, QrCode, Save, Store } from "lucide-react";
import type { PrintMode, Restaurant } from "@/lib/types";

const COLOR_PRESETS = [
  { label: "Amber", value: "#F97316" },
  { label: "Merah", value: "#DC2626" },
  { label: "Teal", value: "#0D9488" },
  { label: "Indigo", value: "#4F46E5" },
  { label: "Cokelat", value: "#92400E" },
];

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Restaurant | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const [uploading, setUploading] = useState<"qris" | "banner" | null>(null);
  const qrisRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function load() {
      try {
        const response = await fetch("/api/admin/settings", { cache: "no-store" });
        const payload = await response.json();
        if (response.ok) setSettings(payload.data);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  function patch(values: Partial<Restaurant>) {
    setSettings((current) => (current ? { ...current, ...values } : current));
  }

  async function uploadImage(file: File, kind: "qris" | "banner") {
    setUploading(kind);
    setMessage(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("kind", kind === "qris" ? "qris" : "branding");
      const response = await fetch("/api/admin/upload", { method: "POST", body: formData });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal unggah");
      patch(kind === "qris" ? { qrisImageUrl: payload.data.url } : { bannerUrl: payload.data.url });
      setMessage({ tone: "ok", text: "Gambar diunggah — jangan lupa simpan." });
    } catch (err) {
      setMessage({ tone: "err", text: err instanceof Error ? err.message : "Gagal unggah" });
    } finally {
      setUploading(null);
    }
  }

  async function save() {
    if (!settings) return;
    setSaving(true);
    setMessage(null);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Gagal menyimpan");
      setSettings(payload.data);
      setMessage({ tone: "ok", text: "Pengaturan tersimpan." });
    } catch (err) {
      setMessage({ tone: "err", text: err instanceof Error ? err.message : "Gagal menyimpan" });
    } finally {
      setSaving(false);
    }
  }

  if (loading || !settings) {
    return (
      <div className="mx-auto max-w-3xl space-y-3">
        <div className="skeleton h-24 w-full" />
        <div className="skeleton h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-20">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight">Pengaturan</h1>
          <p className="text-sm text-ink-soft">Identitas restoran, QRIS, dan preferensi cetak.</p>
        </div>
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
          Simpan
        </button>
      </header>

      {message && (
        <p
          className={`rounded-xl border p-2.5 text-[12px] ${
            message.tone === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </p>
      )}

      <section className="card p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-bold">
          <Store size={16} className="text-brand-600" /> Identitas Restoran
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="nama">
              Nama Restoran
            </label>
            <input
              id="nama"
              value={settings.name}
              onChange={(event) => patch({ name: event.target.value })}
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="alamat">
              Alamat
            </label>
            <input
              id="alamat"
              value={settings.address}
              onChange={(event) => patch({ address: event.target.value })}
              className="input"
            />
          </div>
          <div>
            <label className="label" htmlFor="telepon">
              Telepon / WhatsApp
            </label>
            <input
              id="telepon"
              value={settings.phone}
              onChange={(event) => patch({ phone: event.target.value })}
              className="input"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="label" htmlFor="buka">
                Jam Buka
              </label>
              <input
                id="buka"
                type="time"
                value={settings.openTime}
                onChange={(event) => patch({ openTime: event.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label" htmlFor="tutup">
                Jam Tutup
              </label>
              <input
                id="tutup"
                type="time"
                value={settings.closeTime}
                onChange={(event) => patch({ closeTime: event.target.value })}
                className="input"
              />
            </div>
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="welcome">
              Teks Sambutan
            </label>
            <input
              id="welcome"
              value={settings.welcomeText}
              onChange={(event) => patch({ welcomeText: event.target.value })}
              className="input"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="footer">
              Footer Struk
            </label>
            <input
              id="footer"
              value={settings.footerText}
              onChange={(event) => patch({ footerText: event.target.value })}
              className="input"
            />
          </div>
        </div>

        <div className="mt-3">
          <span className="label">Warna Utama</span>
          <div className="flex flex-wrap items-center gap-2">
            {COLOR_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => patch({ primaryColor: preset.value })}
                className={`h-9 w-9 rounded-xl ${
                  settings.primaryColor === preset.value
                    ? "ring-2 ring-ink ring-offset-2"
                    : ""
                }`}
                style={{ backgroundColor: preset.value }}
                aria-label={preset.label}
              />
            ))}
            <input
              type="color"
              value={settings.primaryColor}
              onChange={(event) => patch({ primaryColor: event.target.value })}
              className="h-9 w-14 cursor-pointer rounded-xl border border-black/10 bg-white p-1"
              aria-label="Warna kustom"
            />
          </div>
        </div>

        <div className="mt-3">
          <span className="label">Banner Menu (opsional)</span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => bannerRef.current?.click()}
              className="grid h-20 w-36 place-items-center overflow-hidden rounded-xl border border-dashed border-black/15 bg-stone-50 text-[11px] text-ink-faint"
            >
              {settings.bannerUrl ? (
                <img src={settings.bannerUrl} alt="Banner" className="h-full w-full object-cover" />
              ) : uploading === "banner" ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <span className="flex flex-col items-center gap-1">
                  <ImagePlus size={18} /> Unggah
                </span>
              )}
            </button>
            {settings.bannerUrl && (
              <button
                onClick={() => patch({ bannerUrl: null })}
                className="text-[11px] font-semibold text-red-500"
              >
                Hapus banner
              </button>
            )}
          </div>
          <input
            ref={bannerRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) uploadImage(file, "banner");
            }}
          />
        </div>
      </section>

      <section className="card p-4">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-bold">
          <QrCode size={16} className="text-brand-600" /> Gambar QRIS
        </h2>
        <p className="mb-3 text-[12px] text-ink-soft">
          QRIS statis restoran. Pelanggan scan lalu unggah bukti bayar.
        </p>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => qrisRef.current?.click()}
            className="grid h-40 w-40 place-items-center overflow-hidden rounded-xl border border-dashed border-black/15 bg-stone-50 text-[11px] text-ink-faint"
          >
            {settings.qrisImageUrl ? (
              <img
                src={settings.qrisImageUrl}
                alt="QRIS"
                className="h-full w-full object-contain"
              />
            ) : uploading === "qris" ? (
              <Loader2 size={20} className="animate-spin" />
            ) : (
              <span className="flex flex-col items-center gap-1">
                <ImagePlus size={20} /> Unggah QRIS
              </span>
            )}
          </button>
          <div className="space-y-2">
            <button onClick={() => qrisRef.current?.click()} className="btn-ghost">
              <ImagePlus size={15} /> Pilih Gambar
            </button>
            {settings.qrisImageUrl && (
              <button
                onClick={() => patch({ qrisImageUrl: null })}
                className="block text-[11px] font-semibold text-red-500"
              >
                Hapus QRIS
              </button>
            )}
            <p className="text-[11px] text-ink-faint">JPG/PNG/WEBP · maks 5 MB</p>
          </div>
        </div>
        <input
          ref={qrisRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) uploadImage(file, "qris");
          }}
        />
      </section>

      <section className="card p-4">
        <h2 className="mb-1 text-sm font-bold">Preferensi Cetak</h2>
        <p className="mb-3 text-[12px] text-ink-soft">
          Default template struk. Tetap bisa diganti saat mencetak.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="print-mode">
              Ukuran Default
            </label>
            <select
              id="print-mode"
              value={settings.defaultPrintMode}
              onChange={(event) =>
                patch({ defaultPrintMode: event.target.value as PrintMode })
              }
              className="input"
            >
              <option value="A4">A4 (printer biasa)</option>
              <option value="THERMAL_80MM">Thermal 80mm</option>
            </select>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-stone-50 px-3 py-2.5">
            <div>
              <p className="text-[13px] font-semibold">Hemat Tinta (Hitam Putih)</p>
              <p className="text-[11px] text-ink-faint">Gunakan grayscale saat mencetak.</p>
            </div>
            <button
              type="button"
              onClick={() => patch({ defaultBw: !settings.defaultBw })}
              className={`relative h-6 w-11 rounded-full transition ${
                settings.defaultBw ? "bg-emerald-500" : "bg-black/20"
              }`}
              aria-label="Toggle hemat tinta"
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
                  settings.defaultBw ? "left-[22px]" : "left-0.5"
                }`}
              />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
