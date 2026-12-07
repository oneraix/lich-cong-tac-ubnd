FROM node:22-bookworm-slim AS builder

WORKDIR /app

# Copy manifests first for layer caching (backend/frontend reference root via file:..)
COPY package*.json ./
COPY backend/package*.json ./backend/
COPY frontend/package*.json ./frontend/

RUN npm --prefix backend ci && npm --prefix frontend ci

# Copy Prisma schema and generate PostgreSQL client
COPY backend/prisma ./backend/prisma
RUN npm --prefix backend run prisma:generate

# Copy sources and build frontend + backend
COPY backend ./backend
COPY frontend ./frontend

RUN npm --prefix frontend run build && npm --prefix backend run build


FROM node:22-bookworm-slim AS runner

RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
ENV TZ=Asia/Ho_Chi_Minh

WORKDIR /app

COPY package*.json ./
COPY backend/package*.json ./backend/
RUN npm --prefix backend ci --omit=dev

# Copy generated Prisma client and compiled backend + frontend assets
COPY --from=builder /app/backend/node_modules/.prisma ./backend/node_modules/.prisma
COPY --from=builder /app/backend/dist ./backend/dist
COPY --from=builder /app/backend/scripts ./backend/scripts
COPY --from=builder /app/backend/prisma ./backend/prisma
COPY --from=builder /app/frontend/dist ./frontend/dist

EXPOSE 3000

CMD ["npm", "--prefix", "backend", "run", "start:deploy"]
