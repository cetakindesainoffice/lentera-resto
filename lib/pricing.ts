import { newId } from "./db";
import type { CartLine, Database, MenuItem, OrderItem } from "./types";

export class CartError extends Error {
  field?: string;
  constructor(message: string, field?: string) {
    super(message);
    this.name = "CartError";
    this.field = field;
  }
}

export interface PricedCart {
  items: OrderItem[];
  subtotal: number;
}

export function priceCart(db: Pick<Database, "menuItems">, lines: CartLine[]): PricedCart {
  if (!Array.isArray(lines) || lines.length === 0) {
    throw new CartError("Pesanan minimal 1 item", "items");
  }

  const items: OrderItem[] = [];
  let subtotal = 0;

  for (const [index, line] of lines.entries()) {
    const menuItem = db.menuItems.find(
      (m) => m.id === line.menuItemId && !m.deletedAt,
    );

    if (!menuItem) {
      throw new CartError("Menu tidak ditemukan", `items[${index}].menuItemId`);
    }
    if (!menuItem.available) {
      throw new CartError(`${menuItem.name} sedang habis`, `items[${index}].menuItemId`);
    }
    if (!Number.isInteger(line.qty) || line.qty < 1 || line.qty > 99) {
      throw new CartError("Jumlah harus 1–99", `items[${index}].qty`);
    }

    const optionIds = Array.isArray(line.optionIds) ? line.optionIds : [];
    const chosen = resolveOptions(menuItem, optionIds, index);
    const variantDelta = chosen.reduce((sum, option) => sum + option.priceDelta, 0);
    const unitPrice = menuItem.price;
    const lineSubtotal = (unitPrice + variantDelta) * line.qty;

    items.push({
      id: newId("oi"),
      menuItemId: menuItem.id,
      name: menuItem.name,
      unitPrice,
      variantDelta,
      qty: line.qty,
      subtotal: lineSubtotal,
      variantText: chosen.length ? chosen.map((option) => option.name).join(", ") : null,
      note: line.note?.trim() ? line.note.trim().slice(0, 160) : null,
    });

    subtotal += lineSubtotal;
  }

  return { items, subtotal };
}

function resolveOptions(menuItem: MenuItem, optionIds: string[], lineIndex: number) {
  const chosen: { name: string; priceDelta: number; groupId: string }[] = [];

  for (const group of menuItem.variants) {
    const selections = group.options.filter((option) => optionIds.includes(option.id));

    if (group.required && selections.length === 0) {
      throw new CartError(
        `Pilih ${group.name} untuk ${menuItem.name}`,
        `items[${lineIndex}].optionIds`,
      );
    }
    if (selections.length > group.maxSelect) {
      throw new CartError(
        `Maksimal ${group.maxSelect} pilihan untuk ${group.name}`,
        `items[${lineIndex}].optionIds`,
      );
    }

    for (const option of selections) {
      chosen.push({ name: option.name, priceDelta: option.priceDelta, groupId: group.id });
    }
  }

  const validIds = new Set(menuItem.variants.flatMap((g) => g.options.map((o) => o.id)));
  for (const id of optionIds) {
    if (!validIds.has(id)) {
      throw new CartError("Varian tidak valid", `items[${lineIndex}].optionIds`);
    }
  }

  return chosen;
}
