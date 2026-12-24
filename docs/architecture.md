# Mimari ve Veri Modeli

## Genel Bakış

Uygulama tek bir Node.js servisidir. Express HTTP isteklerini karşılar, veriler yerel bir SQLite dosyasında tutulur. Basit bir HTML arayüzü aynı servis tarafından sunulur.

```
 Tarayıcı / curl
       │  HTTP (JSON)
       ▼
┌──────────────────────────────┐
│  Express uygulaması (app.js) │
│   ├─ morgan  → erişim logları│
│   ├─ GET /health             │
│   ├─ /api/products  (router) │
│   └─ public/  (statik arayüz)│
└──────────────┬───────────────┘
               │ better-sqlite3
               ▼
        SQLite (data/stock.db)
```

## Katmanlar

| Dosya | Sorumluluk |
|-------|-----------|
| `src/server.js` | Ortam değişkenlerini okur, uygulamayı başlatır, SIGTERM'de düzgün kapanır |
| `src/app.js` | Express uygulamasını kurar (middleware, `/health`, hata yönetimi) |
| `src/routes/products.js` | Ürün endpoint'leri ve girdi doğrulama |
| `src/db.js` | SQLite bağlantısı ve şema oluşturma |
| `public/index.html` | Ürün ekleme / stok güncelleme / uyarı gösteren basit arayüz |
| `tests/products.test.js` | API testleri (bellek içi SQLite ile) |

`createApp(db)` veritabanını parametre olarak aldığı için testler `:memory:` veritabanıyla çalışır; gerçek dosyaya dokunmaz.

## Veri Modeli

Tek tablo: `products`

| Sütun | Tip | Kural |
|-------|-----|-------|
| `id` | INTEGER | Birincil anahtar, otomatik artar |
| `name` | TEXT | Zorunlu |
| `sku` | TEXT | Zorunlu, **benzersiz** |
| `price` | REAL | Zorunlu, ≥ 0 |
| `stock` | INTEGER | Varsayılan 0, ≥ 0 (CHECK kısıtı) |
| `low_stock_threshold` | INTEGER | Varsayılan 5, ≥ 0 |
| `created_at` | TEXT | Oluşturulma zamanı |
| `updated_at` | TEXT | Son stok güncelleme zamanı |

**Düşük stok kuralı:** `stock <= low_stock_threshold`.

## API Özeti

| Metot | Yol | Açıklama | Başarılı kod |
|-------|-----|----------|--------------|
| POST | `/api/products` | Ürün ekle | 201 |
| GET | `/api/products` | Listele (`?q=` arama) | 200 |
| GET | `/api/products/low-stock` | Düşük stoklu ürünler | 200 |
| GET | `/api/products/:id` | Tek ürün | 200 |
| PATCH | `/api/products/:id/stock` | Stok güncelle (`delta` veya `stock`) | 200 |
| DELETE | `/api/products/:id` | Ürün sil | 204 |
| GET | `/health` | Sağlık kontrolü | 200 / 503 |

Hata kodları: 400 (geçersiz girdi, stok < 0), 404 (ürün yok), 409 (SKU çakışması).

## CI/CD ve Dağıtım Mimarisi

```
feature/* branch ──► Pull Request ──► main
                                       │
                     GitHub Actions    ▼
          test ──► Docker build + smoke test ──► image'ı GHCR'ye yayınla
                                       │
                                       ▼
                   Render (render.yaml, Docker) ──► /health
```

- **Docker:** çok aşamalı `node:22-slim` build'i; bağımlılıklar ilk aşamada kurulur, çalışma zamanı image'ı daha küçüktür. Root olmayan kullanıcı ve `HEALTHCHECK` içerir.
- **CI:** her Pull Request ve `main` push'unda testler çalışır, ardından image build edilip container'ın `/health` cevabı kontrol edilir.
- **CD:** `main`'e birleştirilen her değişiklikte image GitHub Container Registry'ye yayınlanır; Render aynı değişiklikte otomatik deploy eder.
- **Kalıcılık notu:** SQLite dosyası container içindeki `/app/data` klasöründedir. Render'ın ücretsiz planında dosya sistemi kalıcı değildir; yeniden dağıtımda veriler sıfırlanır. Bu ders kapsamında demo için kabul edilmiştir. Kalıcılık gerekirse kalıcı disk (persistent disk) bağlanır.
- **Başlangıç verisi:** Boş SQLite veritabanı başlatıldığında 5 demo ürün seed fonksiyonu tarafından otomatik eklenir; mevcut ürünler aynı SKU ile çoğaltılmaz.
- **İzleme:** `/health` endpoint'i, morgan HTTP logları (Render Logs ekranından izlenir) ve Docker `HEALTHCHECK`.
