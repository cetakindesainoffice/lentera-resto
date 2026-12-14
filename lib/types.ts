export type OrderStatus =
  | "MENUNGGU_PEMBAYARAN"
  | "MENUNGGU_VERIFIKASI"
  | "DITOLAK"
  | "DITERIMA"
  | "DIPROSES"
  | "SIAP"
  | "DISAJIKAN"
  | "SELESAI"
  | "DIBATALKAN";

export type PaymentStatus = "BELUM_BAYAR" | "MENUNGGU_VERIFIKASI" | "LUNAS" | "DITOLAK";
export type PaymentMethod = "QRIS" | "CASH";
export type SessionStatus = "OPEN" | "CLOSED";
export type PrintMode = "A4" | "THERMAL_80MM";

export type UserRole = "ADMIN" | "KASIR" | "DAPUR";

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  active: boolean;
  passwordHash: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

export interface VariantOption {
  id: string;
  name: string;
  priceDelta: number;
}

export interface VariantGroup {
  id: string;
  name: string;
  required: boolean;
  maxSelect: number;
  options: VariantOption[];
}

export interface MenuItem {
  id: string;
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
  variants: VariantGroup[];
  order: number;
  deletedAt: string | null;
}

export interface Category {
  id: string;
  name: string;
  order: number;
  active: boolean;
}

export interface DiningTable {
  id: string;
  number: string;
  token: string;
  active: boolean;
  order: number;
  deletedAt: string | null;
}

export interface Session {
  id: string;
  tableId: string;
  token: string;
  status: SessionStatus;
  openedAt: string;
  closedAt: string | null;
}

export interface OrderItem {
  id: string;
  menuItemId: string;
  name: string;
  unitPrice: number;
  variantDelta: number;
  qty: number;
  subtotal: number;
  variantText: string | null;
  note: string | null;
}

export interface Payment {
  method: PaymentMethod;
  status: PaymentStatus;
  amount: number;
  proofUrl: string | null;
  proofName: string | null;
  uploadedAt: string | null;
  verifiedAt: string | null;
  rejectionReason: string | null;
}

export interface TimelineEntry {
  status: OrderStatus;
  at: string;
  actor: "GUEST" | "ADMIN" | "SYSTEM";
}

export interface Order {
  id: string;
  number: string;
  sessionId: string;
  tableId: string;
  tableNumber: string;
  status: OrderStatus;
  subtotal: number;
  total: number;
  note: string | null;
  items: OrderItem[];
  payment: Payment;
  createdAt: string;
  updatedAt: string;
  paidAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  timeline: TimelineEntry[];
  printCount: number;
  lastPrintedAt: string | null;
}

export interface Restaurant {
  name: string;
  logoUrl: string | null;
  address: string;
  phone: string;
  openTime: string;
  closeTime: string;
  qrisImageUrl: string | null;
  primaryColor: string;
  bannerUrl: string | null;
  welcomeText: string;
  footerText: string;
  defaultPrintMode: PrintMode;
  defaultBw: boolean;
}

export interface PrintLog {
  id: string;
  orderId: string;
  mode: PrintMode;
  bw: boolean;
  isReprint: boolean;
  printedAt: string;
}

export interface Database {
  restaurant: Restaurant;
  users: User[];
  tables: DiningTable[];
  categories: Category[];
  menuItems: MenuItem[];
  sessions: Session[];
  orders: Order[];
  counters: Record<string, number>;
  printLogs: PrintLog[];
  idempotency: Record<string, string>;
}

export interface CartLine {
  menuItemId: string;
  qty: number;
  optionIds: string[];
  note?: string;
}

export interface CartLineView {
  key: string;
  item: MenuItem;
  qty: number;
  unitPrice: number;
  variantDelta: number;
  variantText: string | null;
  subtotal: number;
  note: string | null;
}
