import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from "./types";

export function pushTimeline(order: Order, status: OrderStatus, actor: "GUEST" | "ADMIN" | "SYSTEM") {
  order.status = status;
  order.updatedAt = new Date().toISOString();
  order.timeline.push({ status, at: order.updatedAt, actor });
}

export function serializeOrder(order: Order) {
  return {
    id: order.id,
    nomor_pesanan: order.number,
    table: { nomor_meja: order.tableNumber },
    status: order.status,
    status_bayar: order.payment.status,
    metode_bayar: order.payment.method,
    subtotal: order.subtotal,
    total: order.total,
    catatan: order.note,
    items: order.items.map(serializeItem),
    payment: {
      metode: order.payment.method,
      status: order.payment.status,
      jumlah: order.payment.amount,
      proof: order.payment.proofUrl
        ? {
            url: order.payment.proofUrl,
            name: order.payment.proofName,
            uploaded_at: order.payment.uploadedAt,
          }
        : null,
      verified_at: order.payment.verifiedAt,
      rejection_reason: order.payment.rejectionReason,
    },
    timeline: order.timeline.map((entry) => ({
      status: entry.status,
      at: entry.at,
      actor: entry.actor,
    })),
    created_at: order.createdAt,
    updated_at: order.updatedAt,
    paid_at: order.paidAt,
    completed_at: order.completedAt,
    print_count: order.printCount,
    last_printed_at: order.lastPrintedAt,
  };
}

/**
 * Mengubah payload API (snake_case) menjadi tipe `Order` yang dipakai UI.
 * API tetap mengikuti spesifikasi snake_case; konversi dilakukan di klien.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function deserializeOrder(raw: any): Order {
  const payment = raw?.payment ?? {};

  return {
    id: String(raw?.id ?? ""),
    number: String(raw?.nomor_pesanan ?? raw?.number ?? ""),
    sessionId: String(raw?.session_id ?? raw?.sessionId ?? ""),
    tableId: String(raw?.table_id ?? raw?.tableId ?? ""),
    tableNumber: String(raw?.table?.nomor_meja ?? raw?.tableNumber ?? ""),
    status: raw?.status as OrderStatus,
    subtotal: Number(raw?.subtotal ?? 0),
    total: Number(raw?.total ?? 0),
    note: raw?.catatan ?? raw?.note ?? null,
    items: Array.isArray(raw?.items)
      ? raw.items.map(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (item: any): OrderItem => ({
            id: String(item?.id ?? ""),
            menuItemId: String(item?.menu_item_id ?? item?.menuItemId ?? ""),
            name: String(item?.nama ?? item?.name ?? ""),
            unitPrice: Number(item?.harga_satuan ?? item?.unitPrice ?? 0),
            variantDelta: Number(item?.harga_varian ?? item?.variantDelta ?? 0),
            qty: Number(item?.qty ?? 0),
            subtotal: Number(item?.subtotal ?? 0),
            variantText: item?.varian_ringkas ?? item?.variantText ?? null,
            note: item?.catatan ?? item?.note ?? null,
          }),
        )
      : [],
    payment: {
      method: (payment.metode ?? payment.method ?? "QRIS") as PaymentMethod,
      status: (payment.status ?? "BELUM_BAYAR") as PaymentStatus,
      amount: Number(payment.jumlah ?? payment.amount ?? 0),
      proofUrl: payment.proof?.url ?? payment.proofUrl ?? null,
      proofName: payment.proof?.name ?? payment.proofName ?? null,
      uploadedAt: payment.proof?.uploaded_at ?? payment.uploadedAt ?? null,
      verifiedAt: payment.verified_at ?? payment.verifiedAt ?? null,
      rejectionReason: payment.rejection_reason ?? payment.rejectionReason ?? null,
    },
    createdAt: String(raw?.created_at ?? raw?.createdAt ?? ""),
    updatedAt: String(raw?.updated_at ?? raw?.updatedAt ?? ""),
    paidAt: raw?.paid_at ?? raw?.paidAt ?? null,
    completedAt: raw?.completed_at ?? raw?.completedAt ?? null,
    cancelledAt: raw?.cancelled_at ?? raw?.cancelledAt ?? null,
    cancelReason: raw?.cancel_reason ?? raw?.cancelReason ?? null,
    timeline: Array.isArray(raw?.timeline)
      ? raw.timeline.map(
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          (entry: any) => ({
            status: entry?.status as OrderStatus,
            at: String(entry?.at ?? ""),
            actor: entry?.actor ?? "SYSTEM",
          }),
        )
      : [],
    printCount: Number(raw?.print_count ?? raw?.printCount ?? 0),
    lastPrintedAt: raw?.last_printed_at ?? raw?.lastPrintedAt ?? null,
  };
}

export function serializeItem(item: OrderItem) {
  return {
    menu_item_id: item.menuItemId,
    nama: item.name,
    harga_satuan: item.unitPrice,
    harga_varian: item.variantDelta,
    qty: item.qty,
    subtotal: item.subtotal,
    varian_ringkas: item.variantText,
    catatan: item.note,
  };
}

export const KITCHEN_STATUSES: OrderStatus[] = ["DITERIMA", "DIPROSES", "SIAP"];

export const KDS_TRANSITIONS: Record<string, OrderStatus[]> = {
  DITERIMA: ["DIPROSES"],
  DIPROSES: ["SIAP"],
};

export const CASHIER_TRANSITIONS: Record<string, OrderStatus[]> = {
  SIAP: ["DISAJIKAN", "DIBATALKAN"],
  DISAJIKAN: ["SELESAI"],
  DITERIMA: ["DIBATALKAN"],
  DIPROSES: ["DIBATALKAN"],
};
