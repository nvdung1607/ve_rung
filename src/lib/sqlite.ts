import fs from "fs";
import path from "path";
import { createRequire } from "module";

export interface SqliteStatement {
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number | bigint };
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

export interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
  close: () => void;
}

const DB_PATH = path.join(process.cwd(), "data", "ve-rung-ops.db");

declare global {
  // eslint-disable-next-line no-var
  var __verungSqliteDb: SqliteDatabase | undefined;
}

export function getSqliteDb(): SqliteDatabase {
  if (globalThis.__verungSqliteDb) {
    return globalThis.__verungSqliteDb;
  }
  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
  const req = createRequire(import.meta.url);
  const { DatabaseSync } = req("node:sqlite") as {
    DatabaseSync: new (filename: string) => SqliteDatabase;
  };
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  globalThis.__verungSqliteDb = db;
  return db;
}

export function runInTransaction<T>(db: SqliteDatabase, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE;");
  try {
    const result = fn();
    db.exec("COMMIT;");
    return result;
  } catch (err) {
    try {
      db.exec("ROLLBACK;");
    } catch {
      // ignore rollback error
    }
    throw err;
  }
}
