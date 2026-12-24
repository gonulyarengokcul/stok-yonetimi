const request = require('supertest');
const { createDb, seedDemoProducts } = require('../src/db');
const { createApp } = require('../src/app');

let db;
let app;

beforeEach(() => {
  db = createDb(':memory:'); // her testte temiz, geçici veritabanı
  app = createApp(db, { logRequests: false });
});

afterEach(() => db.close());

const sample = { name: 'Kablosuz Mouse', sku: 'MS-001', price: 249.9, stock: 10, low_stock_threshold: 3 };

describe('Demo ürün seed işlemi', () => {
  test('boş veritabanını 5 demo ürünle doldurur ve tekrar çalıştığında ürünleri çoğaltmaz', () => {
    expect(seedDemoProducts(db)).toBe(5);
    expect(seedDemoProducts(db)).toBe(5);
  });
});

describe('Ürün ekleme', () => {
  test('geçerli ürünü 201 ile kaydeder', async () => {
    const res = await request(app).post('/api/products').send(sample);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Kablosuz Mouse', sku: 'MS-001', stock: 10 });
    expect(res.body.id).toBeDefined();
  });

  test('eksik alan için 400 döner', async () => {
    const res = await request(app).post('/api/products').send({ name: 'Sadece isim' });
    expect(res.status).toBe(400);
  });

  test('aynı sku ikinci kez eklenemez (409)', async () => {
    await request(app).post('/api/products').send(sample);
    const res = await request(app).post('/api/products').send(sample);
    expect(res.status).toBe(409);
  });
});

describe('Stok güncelleme', () => {
  test('delta ile stok azaltılır', async () => {
    const { body } = await request(app).post('/api/products').send(sample);
    const res = await request(app).patch(`/api/products/${body.id}/stock`).send({ delta: -4 });
    expect(res.status).toBe(200);
    expect(res.body.stock).toBe(6);
  });

  test('stok sıfırın altına düşürülemez (400)', async () => {
    const { body } = await request(app).post('/api/products').send(sample);
    const res = await request(app).patch(`/api/products/${body.id}/stock`).send({ delta: -11 });
    expect(res.status).toBe(400);

    const after = await request(app).get(`/api/products/${body.id}`);
    expect(after.body.stock).toBe(10); // değişmemeli
  });

  test('olmayan ürün için 404 döner', async () => {
    const res = await request(app).patch('/api/products/999/stock').send({ delta: 1 });
    expect(res.status).toBe(404);
  });
});

describe('Düşük stok uyarısı', () => {
  test('yalnızca eşiğin altındaki/eşit ürünleri listeler', async () => {
    await request(app).post('/api/products').send(sample); // stok 10, eşik 3 -> uyarı yok
    await request(app).post('/api/products').send({ ...sample, sku: 'KB-002', name: 'Klavye', stock: 2 }); // 2 <= 3

    const res = await request(app).get('/api/products/low-stock');
    expect(res.status).toBe(200);
    expect(res.body.count).toBe(1);
    expect(res.body.products[0].sku).toBe('KB-002');
  });

  test('stok eşiğe düşünce ürün uyarı listesine girer', async () => {
    const { body } = await request(app).post('/api/products').send(sample);
    let low = await request(app).get('/api/products/low-stock');
    expect(low.body.count).toBe(0);

    const upd = await request(app).patch(`/api/products/${body.id}/stock`).send({ stock: 3 });
    expect(upd.body.low_stock).toBe(true);

    low = await request(app).get('/api/products/low-stock');
    expect(low.body.count).toBe(1);
  });
});

describe('Listeleme, silme ve health check', () => {
  test('ürünleri listeler ve arama yapar', async () => {
    await request(app).post('/api/products').send(sample);
    await request(app).post('/api/products').send({ ...sample, sku: 'KB-002', name: 'Klavye' });

    const all = await request(app).get('/api/products');
    expect(all.body).toHaveLength(2);

    const found = await request(app).get('/api/products?q=klav');
    expect(found.body).toHaveLength(1);
    expect(found.body[0].sku).toBe('KB-002');
  });

  test('ürünü siler, ikinci silme 404 döner', async () => {
    const { body } = await request(app).post('/api/products').send(sample);
    expect((await request(app).delete(`/api/products/${body.id}`)).status).toBe(204);
    expect((await request(app).delete(`/api/products/${body.id}`)).status).toBe(404);
  });

  test('/health uygulama ve veritabanı durumunu döner', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ status: 'ok', database: 'up' });
  });
});
