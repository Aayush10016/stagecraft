#!/usr/bin/env bash
set -euo pipefail

(
  cd frontend
  npm ci
  npm exec -- vite build
)

node scripts/embed-frontend.cjs
npx --no-install prisma generate --schema backend/prisma/schema.prisma

if [[ -n "${DATABASE_URL:-}" ]]; then
  npx --no-install prisma migrate deploy --schema backend/prisma/schema.prisma
fi

if [[ "${STAGECRAFT_SEED_DEMO_EVENTS:-}" == "1" ]]; then
  : "${DATABASE_URL:?DATABASE_URL is required to seed demo events}"
  npx --no-install prisma db execute --schema backend/prisma/schema.prisma --file scripts/seed-demo-events.sql
fi
