# --- Mini E-Ticaret Stok Yönetimi ---

# 1. aşama: bağımlılıkları kur (better-sqlite3 native modül; gerekirse derlenebilsin diye build araçları var)
FROM node:22-slim AS deps
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends python3 make g++ \
    && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci --omit=dev

# 2. aşama: sadece çalışma zamanı için gerekenler (daha küçük image)
FROM node:22-slim
ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/app/data/stock.db
WORKDIR /app

COPY --from=deps /app/node_modules ./node_modules
COPY package*.json ./
COPY src ./src
COPY public ./public

# SQLite dosyası için yazılabilir klasör; root olmayan kullanıcı ile çalış
RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:'+process.env.PORT+'/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "src/server.js"]
