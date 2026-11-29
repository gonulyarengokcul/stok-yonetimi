const express = require('express');

const isInt = (v) => Number.isInteger(v);

/**
 * Ürün endpoint'leri. Veritabanı dışarıdan verilir (test edilebilirlik için).
 */
function productsRouter(db) {
  const router = express.Router();

  // 1) Ürün ekleme
  router.post('/', (req, res) => {
    const { name, sku, price, stock = 0, low_stock_threshold = 5 } = req.body || {};

    if (typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'name zorunludur' });
    }
    if (typeof sku !== 'string' || !sku.trim()) {
      return res.status(400).json({ error: 'sku zorunludur' });
    }
    if (typeof price !== 'number' || !(price >= 0)) {
      return res.status(400).json({ error: 'price 0 veya daha büyük bir sayı olmalıdır' });
    }
    if (!isInt(stock) || stock < 0) {
      return res.status(400).json({ error: 'stock 0 veya daha büyük bir tam sayı olmalıdır' });
    }
    if (!isInt(low_stock_threshold) || low_stock_threshold < 0) {
      return res.status(400).json({ error: 'low_stock_threshold 0 veya daha büyük bir tam sayı olmalıdır' });
    }

    try {
      const info = db
        .prepare('INSERT INTO products (name, sku, price, stock, low_stock_threshold) VALUES (?, ?, ?, ?, ?)')
        .run(name.trim(), sku.trim(), price, stock, low_stock_threshold);
      const product = db.prepare('SELECT * FROM products WHERE id = ?').get(info.lastInsertRowid);
      return res.status(201).json(product);
    } catch (err) {
      if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return res.status(409).json({ error: 'Bu sku ile kayıtlı bir ürün zaten var' });
      }
      throw err;
    }
  });

  // 2) Ürünleri listeleme (?q= ile isim/sku araması)
  router.get('/', (req, res) => {
    const q = (req.query.q || '').toString().trim();
    const rows = q
      ? db
          .prepare('SELECT * FROM products WHERE name LIKE ? OR sku LIKE ? ORDER BY id')
          .all(`%${q}%`, `%${q}%`)
      : db.prepare('SELECT * FROM products ORDER BY id').all();
    res.json(rows);
  });

  // 3) Düşük stok uyarısı: stock <= low_stock_threshold
  // Not: /:id rotasından ÖNCE tanımlanmalı, yoksa "low-stock" bir id sanılır.
  router.get('/low-stock', (req, res) => {
    const rows = db
      .prepare('SELECT * FROM products WHERE stock <= low_stock_threshold ORDER BY stock ASC, id')
      .all();
    res.json({ count: rows.length, products: rows });
  });

  router.get('/:id', (req, res) => {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Ürün bulunamadı' });
    res.json(product);
  });

  // 4) Stok güncelleme: { "delta": -3 } (artır/azalt) veya { "stock": 20 } (doğrudan ayarla)
  router.patch('/:id/stock', (req, res) => {
    const product = db.prepare('SELECT * FROM products WHERE id = ?').get(req.params.id);
    if (!product) return res.status(404).json({ error: 'Ürün bulunamadı' });

    const { delta, stock } = req.body || {};
    let newStock;

    if (delta !== undefined) {
      if (!isInt(delta)) return res.status(400).json({ error: 'delta tam sayı olmalıdır' });
      newStock = product.stock + delta;
    } else if (stock !== undefined) {
      if (!isInt(stock)) return res.status(400).json({ error: 'stock tam sayı olmalıdır' });
      newStock = stock;
    } else {
      return res.status(400).json({ error: 'delta veya stock gönderilmelidir' });
    }

    if (newStock < 0) {
      return res.status(400).json({ error: 'Stok 0 değerinin altına düşemez' });
    }

    db.prepare("UPDATE products SET stock = ?, updated_at = datetime('now') WHERE id = ?").run(newStock, product.id);
    const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(product.id);
    res.json({ ...updated, low_stock: updated.stock <= updated.low_stock_threshold });
  });

  // 5) Ürün silme
  router.delete('/:id', (req, res) => {
    const info = db.prepare('DELETE FROM products WHERE id = ?').run(req.params.id);
    if (info.changes === 0) return res.status(404).json({ error: 'Ürün bulunamadı' });
    res.status(204).end();
  });

  return router;
}

module.exports = { productsRouter };
