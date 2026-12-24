const { createDb, seedDemoProducts } = require('./db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 3000;
const DB_PATH = process.env.DB_PATH || './data/stock.db';

const db = createDb(DB_PATH);
const demoProductCount = seedDemoProducts(db);
console.log(`Başlangıç demo ürünleri hazır: ${demoProductCount}`);
const app = createApp(db);

const server = app.listen(PORT, () => {
  console.log(`Stok yönetimi servisi ${PORT} portunda çalışıyor (db: ${DB_PATH})`);
});

// Bulut platformları kapatırken düzgün sonlandır
process.on('SIGTERM', () => {
  console.log('SIGTERM alındı, kapatılıyor...');
  server.close(() => {
    db.close();
    process.exit(0);
  });
});
