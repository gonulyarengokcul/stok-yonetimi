const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

/**
 * SQLite veritabanını açar ve şemayı (yoksa) oluşturur.
 * Test sırasında ':memory:' verilerek geçici veritabanı kullanılır.
 */
function createDb(dbPath = './data/stock.db') {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');

  db.exec(`
    CREATE TABLE IF NOT EXISTS products (
      id                  INTEGER PRIMARY KEY AUTOINCREMENT,
      name                TEXT    NOT NULL,
      sku                 TEXT    NOT NULL UNIQUE,
      price               REAL    NOT NULL CHECK (price >= 0),
      stock               INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
      low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
      created_at          TEXT    NOT NULL DEFAULT (datetime('now')),
      updated_at          TEXT    NOT NULL DEFAULT (datetime('now'))
    );
  `);

  return db;
}

module.exports = { createDb };
