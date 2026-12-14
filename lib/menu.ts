import type { Database, MenuItem } from "./types";

export function publicMenu(db: Pick<Database, "categories" | "menuItems">) {
  const categories = db.categories
    .filter((category) => category.active)
    .sort((a, b) => a.order - b.order)
    .map((category) => ({
      id: category.id,
      name: category.name,
      items: db.menuItems
        .filter((item) => item.categoryId === category.id && !item.deletedAt)
        .sort((a, b) => a.order - b.order)
        .map(toPublicItem),
    }));

  return categories;
}

export function toPublicItem(item: MenuItem) {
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
    variants: item.hasVariants ? item.variants : [],
  };
}

export function activeMenuItems(db: Database) {
  return db.menuItems.filter((item) => !item.deletedAt);
}
