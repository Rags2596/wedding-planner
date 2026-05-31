import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COLLECTIONS, NUMERIC_ID_COLLECTIONS } from "./types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, "..", "data");
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = process.env.DB_PATH ?? path.join(DATA_DIR, "wedding.db");

export const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

// Schema: one table per collection. Each row is (id, data JSON).
// settings holds scalar config (couple, budgetTotal, onboarded flag).
const schemaStmts: string[] = [
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  // Legacy tables from the pre-modular menu model. Safe to drop — replaced by `menus`.
  `DROP TABLE IF EXISTS menuHindu`,
  `DROP TABLE IF EXISTS menuWestern`,
  ...COLLECTIONS.map((key) => {
    const idType = NUMERIC_ID_COLLECTIONS.has(key) ? "INTEGER" : "TEXT";
    return `CREATE TABLE IF NOT EXISTS ${key} (id ${idType} PRIMARY KEY, data TEXT NOT NULL)`;
  }),
];
db.transaction(() => schemaStmts.forEach((sql) => db.exec(sql)))();
