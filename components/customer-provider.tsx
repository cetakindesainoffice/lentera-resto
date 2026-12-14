"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type {
  CartLine,
  CartLineView,
  MenuItem,
  PaymentMethod,
  Restaurant,
} from "@/lib/types";

export interface PublicCategory {
  id: string;
  name: string;
  items: MenuItem[];
}

export interface PublicSession {
  id: string;
  status: string;
  opened_at: string;
}

export interface GuestOrderSummary {
  id: string;
  number: string;
  status: string;
  status_bayar: string;
  metode_bayar: PaymentMethod;
  total: number;
  created_at: string;
}

interface CustomerData {
  session: PublicSession;
  table: { id: string; number: string };
  restaurant: Restaurant;
  categories: PublicCategory[];
  orders?: GuestOrderSummary[];
  bill?: { total: number; paid: number; unpaid: number };
}

interface CustomerContextValue {
  token: string;
  data: CustomerData | null;
  loading: boolean;
  error: string | null;
  cart: CartLine[];
  cartViews: CartLineView[];
  noteKey: string | null;
  itemCount: number;
  subtotal: number;
  addToCart: (item: MenuItem, qty: number, optionIds: string[], note?: string) => void;
  updateQty: (index: number, qty: number) => void;
  removeLine: (index: number) => void;
  clearCart: () => void;
  refresh: () => Promise<void>;
  findItem: (id: string) => MenuItem | null;
}

const CustomerContext = createContext<CustomerContextValue | null>(null);

export function CustomerProvider({
  token,
  children,
}: {
  token: string;
  children: React.ReactNode;
}) {
  const [data, setData] = useState<CustomerData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);

  const sessionId = data?.session.id ?? null;
  const cartKey = sessionId ? `lr_cart_${token}_${sessionId}` : null;
  const noteKey = sessionId ? `lr_note_${token}_${sessionId}` : null;

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      setLoading(true);
      setError(null);
      try {
        const response = await fetch("/api/public/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ table_token: token }),
        });
        const payload = await response.json();
        if (!response.ok) {
          throw new Error(payload?.error?.message ?? "Gagal membuka sesi meja");
        }
        if (active) setData(payload.data);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : "Terjadi kesalahan");
      } finally {
        if (active) setLoading(false);
      }
    }

    bootstrap();
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(() => {
    if (!cartKey) {
      setCart([]);
      setHydratedKey(null);
      return;
    }

    try {
      // Hapus keranjang/catatan dari sesi meja sebelumnya agar pelanggan baru
      // di perangkat yang sama tidak mewarisi data pelanggan lama.
      const keep = new Set<string>([cartKey]);
      if (noteKey) keep.add(noteKey);
      const prefixes = [`lr_cart_${token}`, `lr_note_${token}`];
      const stale: string[] = [];

      for (let index = 0; index < localStorage.length; index += 1) {
        const key = localStorage.key(index);
        if (!key) continue;
        const belongsToTable = prefixes.some(
          (prefix) => key === prefix || key.startsWith(`${prefix}_`),
        );
        if (belongsToTable && !keep.has(key)) stale.push(key);
      }
      stale.forEach((key) => localStorage.removeItem(key));

      const raw = localStorage.getItem(cartKey);
      const parsed = raw ? (JSON.parse(raw) as CartLine[]) : [];
      setCart(Array.isArray(parsed) ? parsed : []);
    } catch {
      setCart([]);
    }
    setHydratedKey(cartKey);
  }, [cartKey, noteKey, token]);

  useEffect(() => {
    if (!cartKey || hydratedKey !== cartKey) return;
    try {
      localStorage.setItem(cartKey, JSON.stringify(cart));
    } catch {
      // abaikan storage penuh/diblokir
    }
  }, [cart, cartKey, hydratedKey]);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/public/session", { cache: "no-store" });
      const payload = await response.json();
      if (response.ok) setData(payload.data);
    } catch {
      // biarkan data lama
    }
  }, []);

  const findItem = useCallback(
    (id: string) => {
      if (!data) return null;
      for (const category of data.categories) {
        const found = category.items.find((item) => item.id === id);
        if (found) return found;
      }
      return null;
    },
    [data],
  );

  const addToCart = useCallback(
    (item: MenuItem, qty: number, optionIds: string[], note?: string) => {
      setCart((current) => {
        const sorted = [...optionIds].sort();
        const index = current.findIndex(
          (line) =>
            line.menuItemId === item.id &&
            JSON.stringify([...line.optionIds].sort()) === JSON.stringify(sorted) &&
            (line.note ?? "") === (note ?? ""),
        );
        if (index >= 0) {
          const next = [...current];
          next[index] = { ...next[index], qty: Math.min(99, next[index].qty + qty) };
          return next;
        }
        return [...current, { menuItemId: item.id, qty, optionIds: sorted, note }];
      });
    },
    [],
  );

  const updateQty = useCallback((index: number, qty: number) => {
    setCart((current) => {
      if (qty <= 0) return current.filter((_, i) => i !== index);
      return current.map((line, i) =>
        i === index ? { ...line, qty: Math.min(99, qty) } : line,
      );
    });
  }, []);

  const removeLine = useCallback((index: number) => {
    setCart((current) => current.filter((_, i) => i !== index));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const cartViews = useMemo<CartLineView[]>(() => {
    if (!data) return [];
    return cart.flatMap((line, index) => {
      const item = findItem(line.menuItemId);
      if (!item) return [];
      const options = item.variants
        .flatMap((group) => group.options)
        .filter((option) => line.optionIds.includes(option.id));
      const variantDelta = options.reduce((sum, option) => sum + option.priceDelta, 0);
      return [
        {
          key: String(index),
          item,
          qty: line.qty,
          unitPrice: item.price,
          variantDelta,
          variantText: options.length ? options.map((option) => option.name).join(", ") : null,
          subtotal: (item.price + variantDelta) * line.qty,
          note: line.note ?? null,
        },
      ];
    });
  }, [cart, data, findItem]);

  const subtotal = cartViews.reduce((sum, view) => sum + view.subtotal, 0);
  const itemCount = cartViews.reduce((sum, view) => sum + view.qty, 0);

  return (
    <CustomerContext.Provider
      value={{
        token,
        data,
        loading,
        error,
        cart,
        cartViews,
        noteKey,
        itemCount,
        subtotal,
        addToCart,
        updateQty,
        removeLine,
        clearCart,
        refresh,
        findItem,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
}

export function useCustomer() {
  const context = useContext(CustomerContext);
  if (!context) throw new Error("useCustomer harus dipakai dalam CustomerProvider");
  return context;
}
