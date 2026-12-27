#!/usr/bin/env bash
# Aktualizacja do najnowszej wersji. Kilka sekund przerwy, Caddy w tym czasie wstrzymuje żądania.
#   bash ~/multiselect/deploy/scripts/update.sh
set -euo pipefail
APP="${APP_DIR:-/srv/apps/kursdopolicji}"
cd "$APP"
if grep -q '^APP_IMAGE=kursdopolicji:local' .env; then
  REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
  git -C "$REPO" pull --ff-only
  docker build -t kursdopolicji:local "$REPO"
else
  docker compose pull
fi
docker compose up -d
docker image prune -f >/dev/null
docker compose ps
