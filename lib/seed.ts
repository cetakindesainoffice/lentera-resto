import { hashPassword } from "./password";
import type { Database, User } from "./types";

const categoryFood = "cat-makanan";
const categoryDrink = "cat-minuman";
const categoryDessert = "cat-dessert";

export function createSeedUsers(): User[] {
  const now = new Date().toISOString();
  const adminEmail = process.env.ADMIN_EMAIL || "admin@lenteraresto.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "lentera123";

  return [
    {
      id: "user-admin",
      name: "Gerry",
      email: adminEmail,
      role: "ADMIN",
      active: true,
      passwordHash: hashPassword(adminPassword),
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    },
    {
      id: "user-kasir",
      name: "Kasir 1",
      email: "kasir@lenteraresto.com",
      role: "KASIR",
      active: true,
      passwordHash: hashPassword("kasir123"),
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    },
    {
      id: "user-dapur",
      name: "Chef Dapur",
      email: "dapur@lenteraresto.com",
      role: "DAPUR",
      active: true,
      passwordHash: hashPassword("dapur123"),
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    },
  ];
}

export function createSeedDatabase(): Database {
  return {
    restaurant: {
      name: "Lentera Resto",
      logoUrl: null,
      address: "Jl. Contoh No. 1, Kota Bandung",
      phone: "0812-3456-7890",
      openTime: "10:00",
      closeTime: "22:00",
      qrisImageUrl: "/qris-demo.svg",
      primaryColor: "#F97316",
      bannerUrl: null,
      welcomeText: "Selamat datang di Lentera Resto",
      footerText: "Terima kasih • IG @lenteraresto",
      defaultPrintMode: "A4",
      defaultBw: false,
    },
    users: createSeedUsers(),
    categories: [
      { id: categoryFood, name: "Makanan", order: 1, active: true },
      { id: categoryDrink, name: "Minuman", order: 2, active: true },
      { id: categoryDessert, name: "Dessert", order: 3, active: true },
    ],
    menuItems: [
      {
        id: "item-nasgor",
        categoryId: categoryFood,
        name: "Nasi Goreng Spesial",
        description: "Nasi goreng dengan telur, ayam, dan sayuran segar.",
        price: 35000,
        photoUrl: null,
        emoji: "🍛",
        gradient: "from-orange-400 via-amber-400 to-yellow-300",
        labels: ["Best Seller"],
        available: true,
        hasVariants: true,
        variants: [
          {
            id: "vg-nasgor-pedas",
            name: "Level Pedas",
            required: true,
            maxSelect: 1,
            options: [1, 2, 3, 4, 5].map((level) => ({
              id: `vo-nasgor-pedas-${level}`,
              name: `Level ${level}`,
              priceDelta: 0,
            })),
          },
          {
            id: "vg-nasgor-extra",
            name: "Tambahan",
            required: false,
            maxSelect: 2,
            options: [
              { id: "vo-nasgor-telur", name: "Telur", priceDelta: 5000 },
              { id: "vo-nasgor-keju", name: "Keju", priceDelta: 7000 },
            ],
          },
        ],
        order: 1,
        deletedAt: null,
      },
      {
        id: "item-mieayam",
        categoryId: categoryFood,
        name: "Mie Ayam",
        description: "Mie ayam gurih dengan pangsit dan sawi.",
        price: 25000,
        photoUrl: null,
        emoji: "🍜",
        gradient: "from-yellow-400 via-amber-300 to-orange-300",
        labels: [],
        available: true,
        hasVariants: false,
        variants: [],
        order: 2,
        deletedAt: null,
      },
      {
        id: "item-geprek",
        categoryId: categoryFood,
        name: "Ayam Geprek",
        description: "Ayam crispy digeprek sambal bawang pedas.",
        price: 28000,
        photoUrl: null,
        emoji: "🍗",
        gradient: "from-red-400 via-orange-400 to-amber-300",
        labels: ["Pedas"],
        available: true,
        hasVariants: true,
        variants: [
          {
            id: "vg-geprek-pedas",
            name: "Level Pedas",
            required: true,
            maxSelect: 1,
            options: [1, 2, 3, 4, 5].map((level) => ({
              id: `vo-geprek-pedas-${level}`,
              name: `Level ${level}`,
              priceDelta: 0,
            })),
          },
        ],
        order: 3,
        deletedAt: null,
      },
      {
        id: "item-esteh",
        categoryId: categoryDrink,
        name: "Es Teh",
        description: "Teh manis dingin yang menyegarkan.",
        price: 8000,
        photoUrl: null,
        emoji: "🧋",
        gradient: "from-teal-300 via-emerald-300 to-lime-200",
        labels: [],
        available: true,
        hasVariants: false,
        variants: [],
        order: 4,
        deletedAt: null,
      },
      {
        id: "item-kopisusu",
        categoryId: categoryDrink,
        name: "Es Kopi Susu",
        description: "Kopi susu gula aren dengan es batu.",
        price: 22000,
        photoUrl: null,
        emoji: "☕",
        gradient: "from-stone-400 via-amber-500 to-orange-400",
        labels: ["Best Seller"],
        available: true,
        hasVariants: true,
        variants: [
          {
            id: "vg-kopi-ukuran",
            name: "Ukuran",
            required: true,
            maxSelect: 1,
            options: [
              { id: "vo-kopi-regular", name: "Regular", priceDelta: 0 },
              { id: "vo-kopi-large", name: "Large", priceDelta: 3000 },
            ],
          },
        ],
        order: 5,
        deletedAt: null,
      },
    ],
    tables: Array.from({ length: 8 }, (_, index) => {
      const n = index + 1;
      return {
        id: `table-${String(n).padStart(2, "0")}`,
        number: String(n).padStart(2, "0"),
        token: `11111111-1111-4111-8111-1111111111${String(n).padStart(2, "0")}`,
        active: true,
        order: n,
        deletedAt: null,
      };
    }),
    sessions: [],
    orders: [],
    counters: {},
    printLogs: [],
    idempotency: {},
  };
}
