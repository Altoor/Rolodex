#!/usr/bin/env bash
# All-in-one Rolodex entrypoint: Postgres + backend + web in one container.
#
# Layout:
#   /config/postgres   Postgres data directory
#   /config/token_secret  auto-generated auth token secret
#   /files             user files workspace
#
# Ports: 3001 (web UI), 4000 (API). Postgres is bound to 127.0.0.1 only.
set -euo pipefail

log() { echo "[rolodex] $*"; }

CONFIG_DIR="${ROLODEX_CONFIG_DIR:-/config}"
FILES_DIR="${FILES_ROOT:-/files}"
# Do not inherit the base image's PGDATA (it points inside the container and
# would throw the database away on every update).
PGDATA="${ROLODEX_PGDATA:-$CONFIG_DIR/postgres}"
export PGDATA
PG_PORT=5432
DB_NAME="${POSTGRES_DB:-rolo}"
DB_USER="${POSTGRES_USER:-rolo}"
WEB_PORT="${PORT:-3001}"

mkdir -p "$CONFIG_DIR" "$FILES_DIR" "$PGDATA"

# ---------------------------------------------------------------------------
# Auth secret. Generated once and persisted so restarts keep sessions valid.
# ---------------------------------------------------------------------------
if [[ -z "${TOKEN_SECRET:-}" ]]; then
  if [[ -s "$CONFIG_DIR/token_secret" ]]; then
    TOKEN_SECRET="$(cat "$CONFIG_DIR/token_secret")"
  else
    TOKEN_SECRET="$(openssl rand -hex 32)"
    umask 077
    printf '%s' "$TOKEN_SECRET" >"$CONFIG_DIR/token_secret"
    umask 022
    log "generated TOKEN_SECRET (stored in $CONFIG_DIR/token_secret)"
  fi
fi
export TOKEN_SECRET

# ---------------------------------------------------------------------------
# Postgres: first-run init, then start it as the postgres user.
# ---------------------------------------------------------------------------
if [[ ! -s "$PGDATA/PG_VERSION" ]]; then
  log "initializing Postgres in $PGDATA"
  chown -R postgres:postgres "$PGDATA"
  su postgres -s /bin/bash -c \
    "initdb -D '$PGDATA' --username='$DB_USER' \
      --auth-local=trust --auth-host=trust \
      --encoding=UTF8 --locale=C.UTF-8"
fi

# Postgres refuses to run as root; `exec` makes the postgres process the
# session leader under setsid so the whole group can be signalled later.
setsid su postgres -s /bin/bash -c \
  "exec postgres -D '$PGDATA' -c listen_addresses=127.0.0.1 -c port=$PG_PORT" &
PG_PID=$!

ready=""
for _ in $(seq 1 120); do
  if pg_isready -h 127.0.0.1 -p "$PG_PORT" -U "$DB_USER" >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done
if [[ "$ready" != 1 ]]; then
  log "Postgres did not become ready"
  exit 1
fi

if ! psql "postgresql://$DB_USER@127.0.0.1:$PG_PORT/$DB_NAME" -tAc 'select 1' >/dev/null 2>&1; then
  log "creating database $DB_NAME"
  createdb -h 127.0.0.1 -p "$PG_PORT" -U "$DB_USER" "$DB_NAME"
fi
psql "postgresql://$DB_USER@127.0.0.1:$PG_PORT/$DB_NAME" -v ON_ERROR_STOP=1 \
  -c 'CREATE EXTENSION IF NOT EXISTS vector;' >/dev/null

export DATABASE_URL="postgresql://$DB_USER@127.0.0.1:$PG_PORT/$DB_NAME"
export NODE_ENV=production
export FILES_ROOT="$FILES_DIR"
export PORT="$WEB_PORT"
# Empty means the web app derives the API origin from the browser location.
export API_PUBLIC_ORIGIN="${API_PUBLIC_ORIGIN:-}"
export API_CORS_ORIGINS="${API_CORS_ORIGINS:-*}"
export OLLAMA_BASE_URL="${OLLAMA_BASE_URL:-http://172.17.0.1:11434}"
# The web process proxies /graphql, /files, /health, and /api to the backend
# on the same origin, so a single published port (3001) serves the whole app.
export INTERNAL_API_ORIGIN="${INTERNAL_API_ORIGIN:-http://127.0.0.1:4000}"

# ---------------------------------------------------------------------------
# Migrations. Idempotent; a fresh database is created by the migrator.
# ---------------------------------------------------------------------------
log "applying migrations"
pnpm --filter backend exec tsx src/scripts/baseline.ts
pnpm --filter backend exec tsx src/scripts/migrate.ts

# ---------------------------------------------------------------------------
# Start the API and the web app.
# ---------------------------------------------------------------------------
log "starting backend on :4000 and web on :$WEB_PORT"
setsid pnpm --filter backend exec tsx server.ts &
BACKEND_PID=$!
setsid env PORT="$WEB_PORT" pnpm --filter web start &
WEB_PID=$!

shutdown() {
  trap - TERM INT
  log "shutting down"
  kill -TERM -- -"$WEB_PID" -"$BACKEND_PID" 2>/dev/null || true
  su postgres -s /bin/bash -c \
    "pg_ctl -D '$PGDATA' -m fast -w stop" >/dev/null 2>&1 ||
    kill -TERM -- -"$PG_PID" 2>/dev/null || true
  wait 2>/dev/null || true
}
trap shutdown TERM INT

while true; do
  if ! kill -0 "$PG_PID" 2>/dev/null; then
    log "Postgres exited"
    break
  fi
  if ! kill -0 "$BACKEND_PID" 2>/dev/null; then
    log "backend exited"
    break
  fi
  if ! kill -0 "$WEB_PID" 2>/dev/null; then
    log "web exited"
    break
  fi
  sleep 2
done

shutdown
exit 1
