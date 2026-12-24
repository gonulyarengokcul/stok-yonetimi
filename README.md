# Mini E-Ticaret Stok Yönetimi

Küçük işletmeler için ürün ve stok takibi uygulaması.

- **Ders:** YZM6443 – Modern Yazılım Mühendisliği: Bulut ve DevOps (2026-2027 Güz)
- **Teknolojiler:** Node.js, Express, SQLite (better-sqlite3), Jest, Docker, GitHub Actions, Render

## Temel Fonksiyonlar

1. **Ürün ekleme** – `POST /api/products`
2. **Ürün listeleme / arama** – `GET /api/products` (`?q=` ile isim veya SKU araması)
3. **Stok güncelleme** – `PATCH /api/products/:id/stock` (`{"delta": -3}` ile artır/azalt veya `{"stock": 20}` ile doğrudan ayarla)
4. **Düşük stok uyarısı** – `GET /api/products/low-stock` (stok ≤ uyarı eşiği olan ürünler)
5. **Ürün silme** – `DELETE /api/products/:id`

Ek olarak `GET /health` (sağlık kontrolü) ve `/` adresinde basit bir web arayüzü vardır.

## Fonksiyonel Gereksinimler

| No | Gereksinim |
|----|-----------|
| FR-1 | Kullanıcı ad, SKU, fiyat, stok ve uyarı eşiği vererek ürün ekleyebilmelidir. |
| FR-2 | SKU benzersiz olmalıdır; aynı SKU ile ikinci ürün eklenememelidir. |
| FR-3 | Kullanıcı ürünleri listeleyebilmeli ve ad/SKU'ya göre arayabilmelidir. |
| FR-4 | Kullanıcı bir ürünün stoğunu artırıp azaltabilmeli veya doğrudan ayarlayabilmelidir. |
| FR-5 | Stok hiçbir zaman 0'ın altına düşmemelidir. |
| FR-6 | Stok, ürünün uyarı eşiğine eşit veya altına düştüğünde ürün düşük stok listesinde görünmelidir. |
| FR-7 | Kullanıcı ürün silebilmelidir. |
| FR-8 | Uygulama durumunu `/health` ile bildirmeli ve HTTP isteklerini loglamalıdır. |

## Kurulum ve Çalıştırma

Gereksinim: Node.js 20 veya üzeri.

```bash
git clone https://github.com/gonulyarengokcul/stok-yonetimi
cd stok-yonetimi
npm install
npm start          # http://localhost:3000
```

Ortam değişkenleri: `PORT` (varsayılan 3000), `DB_PATH` (varsayılan `./data/stock.db`).

### Veritabanı ve kalıcılık

Uygulama `better-sqlite3` ile SQLite veritabanına bağlanır; tablo uygulama başlarken oluşturulur. Veritabanı yolu `DB_PATH` ile ayarlanabilir. Canlı serviste bağlantı durumu `/health` üzerinden doğrulanabilir. Render ücretsiz servisi kalıcı disk kullanmadığı için yeniden dağıtım veya yeniden başlatma sonrasında SQLite dosyasındaki veriler korunmayabilir. Kalıcı üretim verisi için Render kalıcı diski veya yönetilen bir veritabanı gerekir; bu projede herkese açık bir veritabanı bağlantı adresi bulunmaz.

### Testler

```bash
npm test
```

### Docker ile çalıştırma

```bash
docker build -t stok-yonetimi .
docker run -p 3000:3000 -v stok-data:/app/data stok-yonetimi
```

### Örnek kullanım

```bash
# Ürün ekle
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Kablosuz Mouse","sku":"MS-001","price":249.9,"stock":10,"low_stock_threshold":3}'

# Stok azalt
curl -X PATCH http://localhost:3000/api/products/1/stock \
  -H "Content-Type: application/json" -d '{"delta":-8}'

# Düşük stok uyarısı
curl http://localhost:3000/api/products/low-stock
```

## DevOps Süreci

| Bileşen | Nerede |
|---------|--------|
| Git / branch / PR | `feature/*` branch'leri Pull Request ile `main`'e birleştirilir |
| Otomatik test | `tests/products.test.js` (11 test, Jest + Supertest) |
| CI | `.github/workflows/ci.yml`: test → Docker build + smoke test |
| CD | `main`'e her push'ta image GitHub Container Registry'ye yayınlanır; Render, `main`'deki değişikliklerde otomatik deploy eder (`render.yaml`) |
| Docker | `Dockerfile` (çok aşamalı, root olmayan kullanıcı, HEALTHCHECK) |
| Cloud deployment | Render (Docker) |
| Monitoring & Logging | `GET /health`, morgan ile HTTP erişim logları (Render → Logs), Docker `HEALTHCHECK` |

## Bağlantılar

- Git Repository: https://github.com/gonulyarengokcul/stok-yonetimi
- Kanban Board: https://github.com/users/gonulyarengokcul/projects/4
- Canlı Demo Videosu: https://drive.google.com/file/d/1UDX2ApQQkZO4coMCAOTCOTqtQ_KfiJGu/view?usp=drive_link
- Cloud Application: https://stok-yonetimi.onrender.com (sağlık kontrolü: https://stok-yonetimi.onrender.com/health)
- Database status: https://stok-yonetimi.onrender.com/health
- Product API: https://stok-yonetimi.onrender.com/api/products
- Low-stock products: https://stok-yonetimi.onrender.com/api/products/low-stock
- CI/CD (GitHub Actions): https://github.com/gonulyarengokcul/stok-yonetimi/actions
- Mimari dokümanı: [docs/architecture.md](docs/architecture.md)

## Final Teslim Dosyaları

Teslim raporu, sunum, kanıt arşivi, Kanban dışa aktarımları, kaynak kod arşivi ve demo veri yedeği [`docs/final-submission/`](docs/final-submission/) klasöründedir.
