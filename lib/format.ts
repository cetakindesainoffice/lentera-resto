import type { OrderStatus, PaymentStatus, UserRole } from "./types";

export function rupiah(value: number): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(Math.round(value));
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function formatTime(iso: string | null): string {
  if (!iso) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}

export function minutesSince(iso: string): number {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
}

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  MENUNGGU_PEMBAYARAN: "Menunggu Pembayaran",
  MENUNGGU_VERIFIKASI: "Menunggu Verifikasi",
  DITOLAK: "Ditolak",
  DITERIMA: "Diterima",
  DIPROSES: "Diproses",
  SIAP: "Siap",
  DISAJIKAN: "Disajikan",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
};

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  BELUM_BAYAR: "Belum Bayar",
  MENUNGGU_VERIFIKASI: "Menunggu Verifikasi",
  LUNAS: "Lunas",
  DITOLAK: "Ditolak",
};

export function orderStatusTone(status: OrderStatus): string {
  switch (status) {
    case "MENUNGGU_PEMBAYARAN":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "MENUNGGU_VERIFIKASI":
      return "bg-sky-100 text-sky-800 border-sky-200";
    case "DITOLAK":
    case "DIBATALKAN":
      return "bg-red-100 text-red-700 border-red-200";
    case "DITERIMA":
      return "bg-indigo-100 text-indigo-700 border-indigo-200";
    case "DIPROSES":
      return "bg-orange-100 text-orange-800 border-orange-200";
    case "SIAP":
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    case "DISAJIKAN":
      return "bg-teal-100 text-teal-700 border-teal-200";
    case "SELESAI":
      return "bg-stone-100 text-stone-600 border-stone-200";
  }
}

export function paymentTone(status: PaymentStatus): string {
  switch (status) {
    case "BELUM_BAYAR":
      return "bg-amber-100 text-amber-800 border-amber-200";
    case "MENUNGGU_VERIFIKASI":
      return "bg-sky-100 text-sky-800 border-sky-200";
    case "LUNAS":
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
    case "DITOLAK":
      return "bg-red-100 text-red-700 border-red-200";
  }
}

export const USER_ROLE_LABEL: Record<UserRole, string> = {
  ADMIN: "Administrator",
  KASIR: "Kasir",
  DAPUR: "Dapur",
};

export function userRoleTone(role: UserRole): string {
  switch (role) {
    case "ADMIN":
      return "bg-brand-100 text-brand-700 border-brand-200";
    case "KASIR":
      return "bg-sky-100 text-sky-700 border-sky-200";
    case "DAPUR":
      return "bg-emerald-100 text-emerald-700 border-emerald-200";
  }
}
