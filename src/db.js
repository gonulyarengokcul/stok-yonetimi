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

const demoProducts = [
  { name: 'Kablosuz Mouse (Demo)', sku: 'DEMO-MOUSE-01', price: 349.9, stock: 2, low_stock_threshold: 5 },
  { name: 'Mekanik Klavye (Demo)', sku: 'DEMO-KEYBOARD-01', price: 1899, stock: 12, low_stock_threshold: 4 },
  { name: 'Bluetooth Kulaklık (Demo)', sku: 'DEMO-HEADSET-01', price: 1249, stock: 7, low_stock_threshold: 3 },
  { name: 'USB-C Çoklayıcı (Demo)', sku: 'DEMO-HUB-01', price: 899, stock: 5, low_stock_threshold: 2 },
  { name: 'Laptop Standı (Demo)', sku: 'DEMO-STAND-01', price: 679, stock: 3, low_stock_threshold: 2 },
];

function seedDemoProducts(db) {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO products
      (name, sku, price, stock, low_stock_threshold)
    VALUES (?, ?, ?, ?, ?)
  `);

  const count = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
  if (count > 0) return count;

  const seed = db.transaction((products) => {
    for (const product of products) {
      insert.run(product.name, product.sku, product.price, product.stock, product.low_stock_threshold);
    }
  });
  seed(demoProducts);
  return db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
}

module.exports = { createDb, seedDemoProducts };
