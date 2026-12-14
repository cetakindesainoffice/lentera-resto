import { getSupabaseAdmin } from "./supabase";
import {
  createSeedUsers,
  getSeedCategories,
  getSeedMenuItems,
  getSeedRestaurant,
  getSeedTables,
} from "./seed";
import type {
  Category,
  Database,
  DiningTable,
  MenuItem,
  Order,
  PrintLog,
  Restaurant,
  Session,
  TimelineEntry,
  User,
} from "./types";

/* -------------------------------------------------------------------------- */
/* Shared helpers                                                             */
/* -------------------------------------------------------------------------- */

export function nowIso(): string {
  return new Date().toISOString();
}

export function jakartaDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${get("year")}${get("month")}${get("day")}`;
}

export function newId(_prefix?: string): string {
  return crypto.randomUUID();
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuidValue(value: string): boolean {
  return UUID_PATTERN.test(value);
}

function fail(error: { message: string } | null, context: string): never {
  throw new Error(`${context}: ${error?.message ?? "unknown Supabase error"}`);
}

/* -------------------------------------------------------------------------- */
/* Row mapping                                                                */
/* -------------------------------------------------------------------------- */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = any;

function mapRestaurant(row: Row): Restaurant {
  return {
    name: row.name,
    logoUrl: row.logo_url,
    address: row.address,
    phone: row.phone,
    openTime: row.open_time,
    closeTime: row.close_time,
    qrisImageUrl: row.qris_image_url,
    primaryColor: row.primary_color,
    bannerUrl: row.banner_url,
    welcomeText: row.welcome_text,
    footerText: row.footer_text,
    defaultPrintMode: row.default_print_mode,
    defaultBw: row.default_bw,
  };
}

function restaurantColumns(patch: Partial<Restaurant>): Record<string, unknown> {
  const map: Record<keyof Restaurant, string> = {
    name: "name",
    logoUrl: "logo_url",
    address: "address",
    phone: "phone",
    openTime: "open_time",
    closeTime: "close_time",
    qrisImageUrl: "qris_image_url",
    primaryColor: "primary_color",
    bannerUrl: "banner_url",
    welcomeText: "welcome_text",
    footerText: "footer_text",
    defaultPrintMode: "default_print_mode",
    defaultBw: "default_bw",
  };
  const columns: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(map) as [keyof Restaurant, string][]) {
    if (patch[key] !== undefined) columns[column] = patch[key];
  }
  return columns;
}

function mapUser(row: Row): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    active: row.active,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastLoginAt: row.last_login_at,
  };
}

function userColumns(patch: Partial<User>): Record<string, unknown> {
  const map: Partial<Record<keyof User, string>> = {
    name: "name",
    email: "email",
    role: "role",
    active: "active",
    passwordHash: "password_hash",
    lastLoginAt: "last_login_at",
  };
  const columns: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(map) as [keyof User, string][]) {
    if (patch[key] !== undefined) columns[column] = patch[key];
  }
  return columns;
}

function mapTable(row: Row): DiningTable {
  return {
    id: row.id,
    number: row.number,
    token: row.token,
    active: row.active,
    order: row.sort_order,
    deletedAt: row.deleted_at,
  };
}

function mapSession(row: Row): Session {
  return {
    id: row.id,
    tableId: row.table_id,
    token: row.token,
    status: row.status,
    openedAt: row.opened_at,
    closedAt: row.closed_at,
  };
}

function mapCategory(row: Row): Category {
  return {
    id: row.id,
    name: row.name,
    order: row.sort_order,
    active: row.active,
  };
}

function mapMenuItem(row: Row): MenuItem {
  return {
    id: row.id,
    categoryId: row.category_id,
    name: row.name,
    description: row.description ?? "",
    price: Number(row.price ?? 0),
    photoUrl: row.photo_url,
    emoji: row.emoji ?? "🍽️",
    gradient: row.gradient ?? "from-orange-400 via-amber-400 to-yellow-300",
    labels: row.labels ?? [],
    available: row.available,
    hasVariants: row.has_variants,
    variants: row.variants ?? [],
    order: row.sort_order,
    deletedAt: row.deleted_at,
  };
}

function mapOrder(row: Row): Order {
  return {
    id: row.id,
    number: row.number,
    sessionId: row.session_id,
    tableId: row.table_id,
    tableNumber: row.table_number,
    status: row.status,
    subtotal: Number(row.subtotal ?? 0),
    total: Number(row.total ?? 0),
    note: row.note,
    items: row.items ?? [],
    payment: row.payment,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    paidAt: row.paid_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    cancelReason: row.cancel_reason,
    timeline: row.timeline ?? [],
    printCount: row.print_count ?? 0,
    lastPrintedAt: row.last_printed_at,
  };
}

function orderColumns(order: Order): Record<string, unknown> {
  return {
    id: order.id,
    number: order.number,
    session_id: order.sessionId,
    table_id: order.tableId,
    table_number: order.tableNumber,
    status: order.status,
    subtotal: order.subtotal,
    total: order.total,
    note: order.note,
    items: order.items,
    payment: order.payment,
    timeline: order.timeline,
    print_count: order.printCount,
    last_printed_at: order.lastPrintedAt,
    paid_at: order.paidAt,
    completed_at: order.completedAt,
    cancelled_at: order.cancelledAt,
    cancel_reason: order.cancelReason,
    created_at: order.createdAt,
    updated_at: order.updatedAt,
  };
}

function orderPatchColumns(patch: Partial<Order>): Record<string, unknown> {
  const map: Partial<Record<keyof Order, string>> = {
    number: "number",
    sessionId: "session_id",
    tableId: "table_id",
    tableNumber: "table_number",
    status: "status",
    subtotal: "subtotal",
    total: "total",
    note: "note",
    items: "items",
    payment: "payment",
    timeline: "timeline",
    printCount: "print_count",
    lastPrintedAt: "last_printed_at",
    paidAt: "paid_at",
    completedAt: "completed_at",
    cancelledAt: "cancelled_at",
    cancelReason: "cancel_reason",
    updatedAt: "updated_at",
  };
  const columns: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(map) as [keyof Order, string][]) {
    if (patch[key] !== undefined) columns[column] = patch[key];
  }
  return columns;
}

function mapPrintLog(row: Row): PrintLog {
  return {
    id: row.id,
    orderId: row.order_id,
    mode: row.mode,
    bw: row.bw,
    isReprint: row.is_reprint,
    printedAt: row.printed_at,
  };
}

/* -------------------------------------------------------------------------- */
/* Seeding                                                                    */
/* -------------------------------------------------------------------------- */

let seedPromise: Promise<void> | null = null;

export function ensureSeed(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seedOnce().catch((error) => {
      seedPromise = null;
      throw error;
    });
  }
  return seedPromise;
}

async function seedOnce(): Promise<void> {
  const sb = getSupabaseAdmin();

  const restaurant = await sb.from("restaurant").select("id").eq("id", 1).maybeSingle();
  if (restaurant.error) fail(restaurant.error, "cek restaurant");
  if (!restaurant.data) {
    const seed = getSeedRestaurant();
    const insert = await sb.from("restaurant").upsert(
      {
        id: 1,
        ...restaurantColumns(seed),
      },
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (insert.error) fail(insert.error, "seed restaurant");
  }

  const categoryCount = await sb.from("categories").select("id", { count: "exact", head: true });
  if (categoryCount.error) fail(categoryCount.error, "cek categories");
  if ((categoryCount.count ?? 0) === 0) {
    const insert = await sb.from("categories").upsert(
      getSeedCategories().map((category) => ({
        id: category.id,
        name: category.name,
        sort_order: category.order,
        active: category.active,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (insert.error) fail(insert.error, "seed categories");
  }

  const menuCount = await sb.from("menu_items").select("id", { count: "exact", head: true });
  if (menuCount.error) fail(menuCount.error, "cek menu_items");
  if ((menuCount.count ?? 0) === 0) {
    const insert = await sb.from("menu_items").upsert(
      getSeedMenuItems().map((item) => ({
        id: item.id,
        category_id: item.categoryId,
        name: item.name,
        description: item.description,
        price: item.price,
        photo_url: item.photoUrl,
        emoji: item.emoji,
        gradient: item.gradient,
        labels: item.labels,
        available: item.available,
        has_variants: item.hasVariants,
        variants: item.variants,
        sort_order: item.order,
        deleted_at: item.deletedAt,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (insert.error) fail(insert.error, "seed menu_items");
  }

  const tableCount = await sb.from("dining_tables").select("id", { count: "exact", head: true });
  if (tableCount.error) fail(tableCount.error, "cek dining_tables");
  if ((tableCount.count ?? 0) === 0) {
    const insert = await sb.from("dining_tables").upsert(
      getSeedTables().map((table) => ({
        id: table.id,
        number: table.number,
        token: table.token,
        active: table.active,
        sort_order: table.order,
        deleted_at: table.deletedAt,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (insert.error) fail(insert.error, "seed dining_tables");
  }

  const userCount = await sb.from("users").select("id", { count: "exact", head: true });
  if (userCount.error) fail(userCount.error, "cek users");
  if ((userCount.count ?? 0) === 0) {
    const users = await createSeedUsers();
    const insert = await sb.from("users").upsert(
      users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email.toLowerCase(),
        role: user.role,
        active: user.active,
        password_hash: user.passwordHash,
        created_at: user.createdAt,
        updated_at: user.updatedAt,
        last_login_at: user.lastLoginAt,
      })),
      { onConflict: "id", ignoreDuplicates: true },
    );
    if (insert.error) fail(insert.error, "seed users");
  }
}

/* -------------------------------------------------------------------------- */
/* Restaurant                                                                 */
/* -------------------------------------------------------------------------- */

export async function getRestaurant(): Promise<Restaurant> {
  await ensureSeed();
  const { data, error } = await getSupabaseAdmin()
    .from("restaurant")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (error) fail(error, "ambil restaurant");
  if (!data) throw new Error("Restaurant belum di-seed");
  return mapRestaurant(data);
}

export async function updateRestaurant(patch: Partial<Restaurant>): Promise<Restaurant> {
  const { data, error } = await getSupabaseAdmin()
    .from("restaurant")
    .update(restaurantColumns(patch))
    .eq("id", 1)
    .select("*")
    .single();
  if (error) fail(error, "update restaurant");
  return mapRestaurant(data);
}

/* -------------------------------------------------------------------------- */
/* Users                                                                      */
/* -------------------------------------------------------------------------- */

export async function listUsers(): Promise<User[]> {
  await ensureSeed();
  const { data, error } = await getSupabaseAdmin()
    .from("users")
    .select("*")
    .order("created_at", { ascending: true });
  if (error) fail(error, "ambil users");
  return (data ?? []).map(mapUser);
}

export async function getUserById(id: string): Promise<User | null> {
  // `.eq("id", ...)` pada kolom uuid akan melempar error Postgres untuk id
  // non-UUID (mis. cookie sesi lama "user-admin"). Perlakukan sebagai tidak ada.
  if (!isUuidValue(id)) return null;
  const { data, error } = await getSupabaseAdmin()
    .from("users")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) fail(error, "ambil user");
  return data ? mapUser(data) : null;
}

export async function getUserByEmail(email: string): Promise<User | null> {
  await ensureSeed();
  const { data, error } = await getSupabaseAdmin()
    .from("users")
    .select("*")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  if (error) fail(error, "ambil user by email");
  return data ? mapUser(data) : null;
}

export async function createUser(input: {
  name: string;
  email: string;
  role: User["role"];
  active: boolean;
  passwordHash: string;
}): Promise<User> {
  const now = nowIso();
  const { data, error } = await getSupabaseAdmin()
    .from("users")
    .insert({
      name: input.name,
      email: input.email.toLowerCase(),
      role: input.role,
      active: input.active,
      password_hash: input.passwordHash,
      created_at: now,
      updated_at: now,
    })
    .select("*")
    .single();
  if (error) fail(error, "buat user");
  return mapUser(data);
}

export async function updateUser(id: string, patch: Partial<User>): Promise<User> {
  const { data, error } = await getSupabaseAdmin()
    .from("users")
    .update(userColumns(patch))
    .eq("id", id)
    .select("*")
    .single();
  if (error) fail(error, "update user");
  return mapUser(data);
}

export async function deleteUser(id: string): Promise<void> {
  const { error } = await getSupabaseAdmin().from("users").delete().eq("id", id);
  if (error) fail(error, "hapus user");
}

export async function touchUserLogin(id: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("users")
    .update({ last_login_at: nowIso() })
    .eq("id", id);
  if (error) fail(error, "update last login");
}

/* -------------------------------------------------------------------------- */
/* Dining tables                                                              */
/* -------------------------------------------------------------------------- */

export async function listTables(): Promise<DiningTable[]> {
  await ensureSeed();
  const { data, error } = await getSupabaseAdmin()
    .from("dining_tables")
    .select("*")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true });
  if (error) fail(error, "ambil dining_tables");
  return (data ?? []).map(mapTable);
}

export async function getTableById(id: string): Promise<DiningTable | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("dining_tables")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) {
    if ((error as { code?: string }).code === "22P02") return null;
    fail(error, "ambil table");
  }
  return data ? mapTable(data) : null;
}

export async function getTableByToken(token: string): Promise<DiningTable | null> {
  await ensureSeed();
  const { data, error } = await getSupabaseAdmin()
    .from("dining_tables")
    .select("*")
    .eq("token", token)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) {
    if ((error as { code?: string }).code === "22P02") return null;
    fail(error, "ambil table by token");
  }
  return data ? mapTable(data) : null;
}

export async function createTable(input: { number: string; order: number }): Promise<DiningTable> {
  const { data, error } = await getSupabaseAdmin()
    .from("dining_tables")
    .insert({ number: input.number, sort_order: input.order })
    .select("*")
    .single();
  if (error) fail(error, "buat table");
  return mapTable(data);
}

export async function updateTable(
  id: string,
  patch: { number?: string; active?: boolean; order?: number },
): Promise<DiningTable> {
  const columns: Record<string, unknown> = {};
  if (patch.number !== undefined) columns.number = patch.number;
  if (patch.active !== undefined) columns.active = patch.active;
  if (patch.order !== undefined) columns.sort_order = patch.order;

  const { data, error } = await getSupabaseAdmin()
    .from("dining_tables")
    .update(columns)
    .eq("id", id)
    .select("*")
    .single();
  if (error) fail(error, "update table");
  return mapTable(data);
}

export async function softDeleteTable(id: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("dining_tables")
    .update({ deleted_at: nowIso(), active: false })
    .eq("id", id);
  if (error) fail(error, "hapus table");
}

export async function regenerateTableToken(id: string): Promise<DiningTable> {
  const { data, error } = await getSupabaseAdmin()
    .from("dining_tables")
    .update({ token: crypto.randomUUID() })
    .eq("id", id)
    .select("*")
    .single();
  if (error) fail(error, "regenerate token");
  return mapTable(data);
}

/* -------------------------------------------------------------------------- */
/* Sessions                                                                   */
/* -------------------------------------------------------------------------- */

export async function listSessions(): Promise<Session[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("table_sessions")
    .select("*")
    .order("opened_at", { ascending: false });
  if (error) fail(error, "ambil sessions");
  return (data ?? []).map(mapSession);
}

export async function getSessionByToken(token: string): Promise<Session | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("table_sessions")
    .select("*")
    .eq("token", token)
    .maybeSingle();
  if (error) {
    if ((error as { code?: string }).code === "22P02") return null;
    fail(error, "ambil session by token");
  }
  return data ? mapSession(data) : null;
}

export async function getOpenSessionForTable(tableId: string): Promise<Session | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("table_sessions")
    .select("*")
    .eq("table_id", tableId)
    .eq("status", "OPEN")
    .maybeSingle();
  if (error) fail(error, "ambil open session");
  return data ? mapSession(data) : null;
}

export async function getOrCreateSession(tableId: string): Promise<Session> {
  const existing = await getOpenSessionForTable(tableId);
  if (existing) return existing;

  const { data, error } = await getSupabaseAdmin()
    .from("table_sessions")
    .insert({ table_id: tableId, status: "OPEN", opened_at: nowIso() })
    .select("*")
    .single();

  if (error) {
    if ((error as { code?: string }).code === "23505") {
      const race = await getOpenSessionForTable(tableId);
      if (race) return race;
    }
    fail(error, "buat session");
  }
  return mapSession(data);
}

export async function closeSession(sessionId: string): Promise<Session> {
  const { data, error } = await getSupabaseAdmin()
    .from("table_sessions")
    .update({ status: "CLOSED", closed_at: nowIso() })
    .eq("id", sessionId)
    .select("*")
    .single();
  if (error) fail(error, "tutup session");
  return mapSession(data);
}

/* -------------------------------------------------------------------------- */
/* Categories                                                                 */
/* -------------------------------------------------------------------------- */

export async function listCategories(): Promise<Category[]> {
  await ensureSeed();
  const { data, error } = await getSupabaseAdmin()
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });
  if (error) fail(error, "ambil categories");
  return (data ?? []).map(mapCategory);
}

export async function createCategory(input: {
  name: string;
  order: number;
  active: boolean;
}): Promise<Category> {
  const { data, error } = await getSupabaseAdmin()
    .from("categories")
    .insert({ name: input.name, sort_order: input.order, active: input.active })
    .select("*")
    .single();
  if (error) fail(error, "buat category");
  return mapCategory(data);
}

export async function updateCategory(
  id: string,
  patch: { name?: string; order?: number; active?: boolean },
): Promise<Category> {
  const columns: Record<string, unknown> = {};
  if (patch.name !== undefined) columns.name = patch.name;
  if (patch.order !== undefined) columns.sort_order = patch.order;
  if (patch.active !== undefined) columns.active = patch.active;

  const { data, error } = await getSupabaseAdmin()
    .from("categories")
    .update(columns)
    .eq("id", id)
    .select("*")
    .single();
  if (error) fail(error, "update category");
  return mapCategory(data);
}

export async function deleteCategory(id: string): Promise<void> {
  const sb = getSupabaseAdmin();
  // Soft-deleted menu items still reference the category via FK; remove them
  // first so the category can be deleted. Active items are blocked by the route.
  const cleanup = await sb
    .from("menu_items")
    .delete()
    .eq("category_id", id)
    .not("deleted_at", "is", null);
  if (cleanup.error) fail(cleanup.error, "bersihkan menu terhapus");

  const { error } = await sb.from("categories").delete().eq("id", id);
  if (error) fail(error, "hapus category");
}

export async function countMenuItemsInCategory(categoryId: string): Promise<number> {
  const { count, error } = await getSupabaseAdmin()
    .from("menu_items")
    .select("id", { count: "exact", head: true })
    .eq("category_id", categoryId)
    .is("deleted_at", null);
  if (error) fail(error, "hitung menu kategori");
  return count ?? 0;
}

/* -------------------------------------------------------------------------- */
/* Menu items                                                                 */
/* -------------------------------------------------------------------------- */

export async function listMenuItems(): Promise<MenuItem[]> {
  await ensureSeed();
  const { data, error } = await getSupabaseAdmin()
    .from("menu_items")
    .select("*")
    .is("deleted_at", null)
    .order("sort_order", { ascending: true });
  if (error) fail(error, "ambil menu_items");
  return (data ?? []).map(mapMenuItem);
}

export async function getMenuItem(id: string): Promise<MenuItem | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("menu_items")
    .select("*")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();
  if (error) {
    if ((error as { code?: string }).code === "22P02") return null;
    fail(error, "ambil menu item");
  }
  return data ? mapMenuItem(data) : null;
}

export async function createMenuItem(item: MenuItem): Promise<MenuItem> {
  const { data, error } = await getSupabaseAdmin()
    .from("menu_items")
    .insert(menuItemColumns(item))
    .select("*")
    .single();
  if (error) fail(error, "buat menu item");
  return mapMenuItem(data);
}

export async function updateMenuItem(id: string, patch: Partial<MenuItem>): Promise<MenuItem> {
  const { data, error } = await getSupabaseAdmin()
    .from("menu_items")
    .update(menuItemPatchColumns(patch))
    .eq("id", id)
    .select("*")
    .single();
  if (error) fail(error, "update menu item");
  return mapMenuItem(data);
}

export async function softDeleteMenuItem(id: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("menu_items")
    .update({ deleted_at: nowIso(), available: false })
    .eq("id", id);
  if (error) fail(error, "hapus menu item");
}

function menuItemColumns(item: MenuItem): Record<string, unknown> {
  return {
    id: item.id,
    category_id: item.categoryId,
    name: item.name,
    description: item.description,
    price: item.price,
    photo_url: item.photoUrl,
    emoji: item.emoji,
    gradient: item.gradient,
    labels: item.labels,
    available: item.available,
    has_variants: item.hasVariants,
    variants: item.variants,
    sort_order: item.order,
    deleted_at: item.deletedAt,
  };
}

function menuItemPatchColumns(patch: Partial<MenuItem>): Record<string, unknown> {
  const map: Partial<Record<keyof MenuItem, string>> = {
    categoryId: "category_id",
    name: "name",
    description: "description",
    price: "price",
    photoUrl: "photo_url",
    emoji: "emoji",
    gradient: "gradient",
    labels: "labels",
    available: "available",
    hasVariants: "has_variants",
    variants: "variants",
    order: "sort_order",
    deletedAt: "deleted_at",
  };
  const columns: Record<string, unknown> = {};
  for (const [key, column] of Object.entries(map) as [keyof MenuItem, string][]) {
    if (patch[key] !== undefined) columns[column] = patch[key];
  }
  return columns;
}

/* -------------------------------------------------------------------------- */
/* Orders                                                                     */
/* -------------------------------------------------------------------------- */

export async function nextOrderNumber(): Promise<string> {
  const { data, error } = await getSupabaseAdmin().rpc("next_order_number");
  if (error) fail(error, "generate nomor pesanan");
  return String(data);
}

export async function listOrders(): Promise<Order[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("orders")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) fail(error, "ambil orders");
  return (data ?? []).map(mapOrder);
}

export async function listOrdersBySession(sessionId: string): Promise<Order[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("orders")
    .select("*")
    .eq("session_id", sessionId)
    .order("created_at", { ascending: true });
  if (error) fail(error, "ambil orders sesi");
  return (data ?? []).map(mapOrder);
}

export async function getOrderById(id: string): Promise<Order | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("orders")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) {
    if ((error as { code?: string }).code === "22P02") return null;
    fail(error, "ambil order");
  }
  return data ? mapOrder(data) : null;
}

export async function insertOrder(order: Order): Promise<Order> {
  const { data, error } = await getSupabaseAdmin()
    .from("orders")
    .insert(orderColumns(order))
    .select("*")
    .single();
  if (error) fail(error, "buat order");
  return mapOrder(data);
}

export async function updateOrder(id: string, patch: Partial<Order>): Promise<Order> {
  const { data, error } = await getSupabaseAdmin()
    .from("orders")
    .update(orderPatchColumns(patch))
    .eq("id", id)
    .select("*")
    .single();
  if (error) fail(error, "update order");
  return mapOrder(data);
}

export async function appendTimelineEntry(
  order: Order,
  status: Order["status"],
  actor: TimelineEntry["actor"],
): Promise<Order> {
  const now = nowIso();
  const timeline = [...order.timeline, { status, at: now, actor }];
  return updateOrder(order.id, { status, timeline, updatedAt: now });
}

/* -------------------------------------------------------------------------- */
/* Idempotency                                                                */
/* -------------------------------------------------------------------------- */

export async function findIdempotentOrder(key: string): Promise<Order | null> {
  const { data, error } = await getSupabaseAdmin()
    .from("idempotency_keys")
    .select("order_id")
    .eq("key", key)
    .maybeSingle();
  if (error) fail(error, "cek idempotency");
  if (!data?.order_id) return null;
  return getOrderById(data.order_id);
}

export async function saveIdempotency(key: string, orderId: string): Promise<void> {
  const { error } = await getSupabaseAdmin()
    .from("idempotency_keys")
    .upsert({ key, order_id: orderId }, { onConflict: "key", ignoreDuplicates: true });
  if (error) fail(error, "simpan idempotency");
}

/* -------------------------------------------------------------------------- */
/* Print logs                                                                 */
/* -------------------------------------------------------------------------- */

export async function listPrintLogs(): Promise<PrintLog[]> {
  const { data, error } = await getSupabaseAdmin()
    .from("print_logs")
    .select("*")
    .order("printed_at", { ascending: false });
  if (error) fail(error, "ambil print_logs");
  return (data ?? []).map(mapPrintLog);
}

export async function insertPrintLog(log: PrintLog): Promise<PrintLog> {
  const { data, error } = await getSupabaseAdmin()
    .from("print_logs")
    .insert({
      id: log.id,
      order_id: log.orderId,
      mode: log.mode,
      bw: log.bw,
      is_reprint: log.isReprint,
      printed_at: log.printedAt,
    })
    .select("*")
    .single();
  if (error) fail(error, "simpan print log");
  return mapPrintLog(data);
}

/* -------------------------------------------------------------------------- */
/* Reports/dashboard read model                                               */
/* -------------------------------------------------------------------------- */

export async function loadDatabase(): Promise<Database> {
  await ensureSeed();
  const [restaurant, users, categories, menuItems, tables, sessions, orders, printLogs] =
    await Promise.all([
      getRestaurant(),
      listUsers(),
      listCategories(),
      listMenuItems(),
      listTables(),
      listSessions(),
      listOrders(),
      listPrintLogs(),
    ]);

  return {
    restaurant,
    users,
    categories,
    menuItems,
    tables,
    sessions,
    orders,
    counters: {},
    printLogs,
    idempotency: {},
  };
}
