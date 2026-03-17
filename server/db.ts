import Database from "better-sqlite3";

export type Db = Database.Database;

export function createDb(dbFile?: string): Db {
  const dbFilePath = dbFile ?? process.env.DB_PATH ?? "impulse.db";
  return new Database(dbFilePath);
}

export function initDb(db: Db) {
  // Initialize database schema
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password TEXT,
      google_id TEXT UNIQUE,
      name TEXT,
      is_premium INTEGER DEFAULT 0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      name TEXT NOT NULL,
      price REAL NOT NULL,
      category TEXT,
      url TEXT,
      notes TEXT,
      wait_period_hours INTEGER DEFAULT 48,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'waiting',
      decision_at DATETIME,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Migration: Add columns if they don't exist
  try {
    const tableInfo = db.prepare("PRAGMA table_info(items)").all() as any[];
    const columns = tableInfo.map((col) => col.name);

    if (!columns.includes("user_id")) {
      db.exec(
        "ALTER TABLE items ADD COLUMN user_id INTEGER REFERENCES users(id)",
      );
      console.log("Added 'user_id' column to 'items' table");
    }
    if (!columns.includes("notes")) {
      db.exec("ALTER TABLE items ADD COLUMN notes TEXT");
      console.log("Added 'notes' column to 'items' table");
    }
    if (!columns.includes("wait_period_hours")) {
      db.exec(
        "ALTER TABLE items ADD COLUMN wait_period_hours INTEGER DEFAULT 48",
      );
      console.log("Added 'wait_period_hours' column to 'items' table");
    }
    if (!columns.includes("decision_at")) {
      db.exec("ALTER TABLE items ADD COLUMN decision_at DATETIME");
      console.log("Added 'decision_at' column to 'items' table");
    }
    if (!columns.includes("url")) {
      db.exec("ALTER TABLE items ADD COLUMN url TEXT");
      console.log("Added 'url' column to 'items' table");
    }
  } catch (err) {
    console.error("Migration error:", err);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    )
  `);

  db.exec(`
    CREATE TABLE IF NOT EXISTS tokens (
      token TEXT PRIMARY KEY,
      user_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users (id)
    )
  `);

  // Set default settings if not exists
  const setupSettings = db.prepare(
    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)",
  );
  setupSettings.run("is_premium", "false");
  setupSettings.run("install_date", new Date().toISOString());
}
