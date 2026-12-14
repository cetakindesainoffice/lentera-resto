import { jakartaDateKey } from "./db";
import type { Database, Order } from "./types";

export function dateKeyOf(iso: string | null): string {
  if (!iso) return "";
  return jakartaDateKey(new Date(iso));
}

export function normalizeDateKey(value: string): string {
  return value.replace(/-/g, "");
}

export function paidOrdersBetween(db: Database, from: string, to: string): Order[] {
  const fromKey = normalizeDateKey(from);
  const toKey = normalizeDateKey(to);
  return db.orders.filter((order) => {
    if (order.payment.status !== "LUNAS" || !order.paidAt) return false;
    const key = dateKeyOf(order.paidAt);
    return key >= fromKey && key <= toKey;
  });
}

export function buildSummary(db: Database, from: string, to: string) {
  const orders = paidOrdersBetween(db, from, to);
  const omzet = orders.reduce((sum, order) => sum + order.total, 0);
  const qris = orders.filter((order) => order.payment.method === "QRIS");
  const cash = orders.filter((order) => order.payment.method === "CASH");

  return {
    omzet,
    jumlah_pesanan: orders.length,
    rata_rata: orders.length ? Math.round(omzet / orders.length) : 0,
    metode: {
      QRIS: {
        jumlah: qris.length,
        total: qris.reduce((sum, order) => sum + order.total, 0),
      },
      CASH: {
        jumlah: cash.length,
        total: cash.reduce((sum, order) => sum + order.total, 0),
      },
    },
  };
}

export function buildTopMenu(db: Database, from: string, to: string, limit = 10) {
  const orders = paidOrdersBetween(db, from, to);
  const map = new Map<string, { name: string; qty: number; omzet: number }>();

  for (const order of orders) {
    for (const item of order.items) {
      const current = map.get(item.menuItemId) ?? {
        name: item.name,
        qty: 0,
        omzet: 0,
      };
      current.qty += item.qty;
      current.omzet += item.subtotal;
      map.set(item.menuItemId, current);
    }
  }

  return Array.from(map.entries())
    .map(([menuItemId, value]) => ({ menuItemId, ...value }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, limit);
}

export function buildDaily(db: Database, from: string, to: string) {
  const map = new Map<string, { omzet: number; pesanan: number }>();
  const fromKey = normalizeDateKey(from);
  const toKey = normalizeDateKey(to);

  for (const order of db.orders) {
    if (order.payment.status !== "LUNAS" || !order.paidAt) continue;
    const key = jakartaDateKey(new Date(order.paidAt));
    if (key < fromKey || key > toKey) continue;
    const current = map.get(key) ?? { omzet: 0, pesanan: 0 };
    current.omzet += order.total;
    current.pesanan += 1;
    map.set(key, current);
  }

  return Array.from(map.entries())
    .map(([tanggal, value]) => ({ tanggal, ...value }))
    .sort((a, b) => a.tanggal.localeCompare(b.tanggal));
}

export function buildHourly(db: Database, from: string, to: string) {
  const orders = paidOrdersBetween(db, from, to);
  const buckets = new Map<number, number>();

  for (const order of orders) {
    const hour = Number(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        hour12: false,
      }).format(new Date(order.createdAt)),
    );
    buckets.set(hour, (buckets.get(hour) ?? 0) + 1);
  }

  return Array.from(buckets.entries())
    .map(([jam, jumlah]) => ({ jam, jumlah_pesanan: jumlah }))
    .sort((a, b) => a.jam - b.jam);
}
