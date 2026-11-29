const express = require('express');
const morgan = require('morgan');
const path = require('path');
const { productsRouter } = require('./routes/products');

/**
 * Express uygulamasını oluşturur. Veritabanı dışarıdan verilir;
 * böylece testlerde ':memory:' veritabanı kullanılabilir.
 */
function createApp(db, { logRequests = true } = {}) {
  const app = express();
  const startedAt = Date.now();

  app.use(express.json());
  if (logRequests) app.use(morgan('combined')); // Monitoring & Logging: her HTTP isteği loglanır

  // Health check: bulut platformu ve izleme için
  app.get('/health', (req, res) => {
    try {
      db.prepare('SELECT 1').get();
      res.json({
        status: 'ok',
        database: 'up',
        uptime_seconds: Math.round((Date.now() - startedAt) / 1000),
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      res.status(503).json({ status: 'error', database: 'down' });
    }
  });

  app.use('/api/products', productsRouter(db));
  app.use(express.static(path.join(__dirname, '..', 'public')));

  // JSON gövdesi bozuksa 400 dön
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Geçersiz JSON' });
    }
    console.error(err);
    res.status(500).json({ error: 'Sunucu hatası' });
  });

  return app;
}

module.exports = { createApp };
