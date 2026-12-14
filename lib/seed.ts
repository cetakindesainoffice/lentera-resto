import { hashPassword } from "./password";
import type { Category, Database, DiningTable, MenuItem, Restaurant, User } from "./types";

export const SEED_CATEGORY_FOOD = "11111111-1111-4111-8111-111111111001";
export const SEED_CATEGORY_DRINK = "11111111-1111-4111-8111-111111111002";
export const SEED_CATEGORY_DESSERT = "11111111-1111-4111-8111-111111111003";

const seedRestaurant: Restaurant = {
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
};

const seedCategories: Category[] = [
  { id: SEED_CATEGORY_FOOD, name: "Makanan", order: 1, active: true },
  { id: SEED_CATEGORY_DRINK, name: "Minuman", order: 2, active: true },
  { id: SEED_CATEGORY_DESSERT, name: "Dessert", order: 3, active: true },
];

const seedMenuItems: MenuItem[] = [
  {
    id: "11111111-1111-4111-8111-111111111101",
    categoryId: SEED_CATEGORY_FOOD,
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
        id: "11111111-1111-4111-8111-111111112101",
        name: "Level Pedas",
        required: true,
        maxSelect: 1,
        options: [1, 2, 3, 4, 5].map((level) => ({
          id: `11111111-1111-4111-8111-11111111211${level}`,
          name: `Level ${level}`,
          priceDelta: 0,
        })),
      },
      {
        id: "11111111-1111-4111-8111-111111112201",
        name: "Tambahan",
        required: false,
        maxSelect: 2,
        options: [
          { id: "11111111-1111-4111-8111-111111112202", name: "Telur", priceDelta: 5000 },
          { id: "11111111-1111-4111-8111-111111112203", name: "Keju", priceDelta: 7000 },
        ],
      },
    ],
    order: 1,
    deletedAt: null,
  },
  {
    id: "11111111-1111-4111-8111-111111111102",
    categoryId: SEED_CATEGORY_FOOD,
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
    id: "11111111-1111-4111-8111-111111111103",
    categoryId: SEED_CATEGORY_FOOD,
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
        id: "11111111-1111-4111-8111-111111112301",
        name: "Level Pedas",
        required: true,
        maxSelect: 1,
        options: [1, 2, 3, 4, 5].map((level) => ({
          id: `11111111-1111-4111-8111-11111111231${level}`,
          name: `Level ${level}`,
          priceDelta: 0,
        })),
      },
    ],
    order: 3,
    deletedAt: null,
  },
  {
    id: "11111111-1111-4111-8111-111111111104",
    categoryId: SEED_CATEGORY_DRINK,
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
    id: "11111111-1111-4111-8111-111111111105",
    categoryId: SEED_CATEGORY_DRINK,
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
        id: "11111111-1111-4111-8111-111111112401",
        name: "Ukuran",
        required: true,
        maxSelect: 1,
        options: [
          { id: "11111111-1111-4111-8111-111111112402", name: "Regular", priceDelta: 0 },
          { id: "11111111-1111-4111-8111-111111112403", name: "Large", priceDelta: 3000 },
        ],
      },
    ],
    order: 5,
    deletedAt: null,
  },
];

const seedTables: DiningTable[] = Array.from({ length: 8 }, (_, index) => {
  const n = index + 1;
  const suffix = String(n).padStart(2, "0");
  return {
    id: `11111111-1111-4111-8111-1111111112${suffix}`,
    number: suffix,
    token: `11111111-1111-4111-8111-1111111113${suffix}`,
    active: true,
    order: n,
    deletedAt: null,
  };
});

export async function createSeedUsers(): Promise<User[]> {
  const now = new Date().toISOString();
  const adminEmail = process.env.ADMIN_EMAIL || "admin@lenteraresto.com";
  const adminPassword = process.env.ADMIN_PASSWORD || "lentera123";

  return [
    {
      id: "11111111-1111-4111-8111-111111111401",
      name: "Gerry",
      email: adminEmail,
      role: "ADMIN",
      active: true,
      passwordHash: await hashPassword(adminPassword),
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    },
    {
      id: "11111111-1111-4111-8111-111111111402",
      name: "Kasir 1",
      email: "kasir@lenteraresto.com",
      role: "KASIR",
      active: true,
      passwordHash: await hashPassword("kasir123"),
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    },
    {
      id: "11111111-1111-4111-8111-111111111403",
      name: "Chef Dapur",
      email: "dapur@lenteraresto.com",
      role: "DAPUR",
      active: true,
      passwordHash: await hashPassword("dapur123"),
      createdAt: now,
      updatedAt: now,
      lastLoginAt: null,
    },
  ];
}

export async function createSeedDatabase(): Promise<Database> {
  return {
    restaurant: seedRestaurant,
    users: await createSeedUsers(),
    categories: seedCategories,
    menuItems: seedMenuItems,
    tables: seedTables,
    sessions: [],
    orders: [],
    counters: {},
    printLogs: [],
    idempotency: {},
  };
}

export function getSeedRestaurant(): Restaurant {
  return seedRestaurant;
}

export function getSeedCategories(): Category[] {
  return seedCategories;
}

export function getSeedMenuItems(): MenuItem[] {
  return seedMenuItems;
}

export function getSeedTables(): DiningTable[] {
  return seedTables;
}
