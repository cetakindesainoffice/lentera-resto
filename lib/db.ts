import fs from "node:fs";
import path from "node:path";
import { createSeedDatabase, createSeedUsers } from "./seed";
import type { Database } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "db.json");

declare global {
  // eslint-disable-next-line no-var
  var __lenteraDb: Database | undefined;
}

function ensureLoaded(): Database {
  if (globalThis.__lenteraDb) return globalThis.__lenteraDb;

  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf8");
      const parsed = JSON.parse(raw) as Database;

      // Migrasi database lama: tambahkan akun default bila belum ada.
      if (!Array.isArray(parsed.users) || parsed.users.length === 0) {
        parsed.users = createSeedUsers();
        persist(parsed);
        return parsed;
      }

      globalThis.__lenteraDb = parsed;
      return parsed;
    }
  } catch (error) {
    console.error("Gagal membaca database, memakai seed baru:", error);
  }

  const seed = createSeedDatabase();
  persist(seed);
  return seed;
}

function persist(db: Database) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = `${DB_PATH}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), "utf8");
  fs.renameSync(tmp, DB_PATH);
  globalThis.__lenteraDb = db;
}

export function getDb(): Database {
  return ensureLoaded();
}

export function mutateDb<T>(mutator: (db: Database) => T): T {
  const db = ensureLoaded();
  const result = mutator(db);
  persist(db);
  return result;
}

export function resetDb() {
  const seed = createSeedDatabase();
  persist(seed);
  return seed;
}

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

export function nextOrderNumber(db: Database): string {
  const key = jakartaDateKey();
  const seq = (db.counters[key] ?? 0) + 1;
  db.counters[key] = seq;
  return `LR-${key}-${String(seq).padStart(4, "0")}`;
}

export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

export function findTableByToken(db: Database, token: string) {
  return db.tables.find((t) => t.token === token && !t.deletedAt) ?? null;
}

export function findTableById(db: Database, id: string) {
  return db.tables.find((t) => t.id === id) ?? null;
}

export function getOpenSessionForTable(db: Database, tableId: string) {
  return db.sessions.find((s) => s.tableId === tableId && s.status === "OPEN") ?? null;
}

export function getOrCreateSession(db: Database, tableId: string) {
  const existing = getOpenSessionForTable(db, tableId);
  if (existing) return existing;

  const session = {
    id: newId("ses"),
    tableId,
    token: crypto.randomUUID(),
    status: "OPEN" as const,
    openedAt: nowIso(),
    closedAt: null,
  };
  db.sessions.push(session);
  return session;
}

export function getSessionByToken(db: Database, token: string) {
  return db.sessions.find((s) => s.token === token) ?? null;
}

export function closeSession(db: Database, sessionId: string) {
  const session = db.sessions.find((s) => s.id === sessionId);
  if (!session) return null;
  session.status = "CLOSED";
  session.closedAt = nowIso();
  return session;
}
