#!/usr/bin/env bash
# Pierwsza instalacja na serwerze, na którym działa już Caddy z /srv/proxy.
#   bash deploy/scripts/install.sh            # gotowy obraz z GitHuba
#   bash deploy/scripts/install.sh --build    # budowa na serwerze, potrzeba około 2 GB RAM
# Można uruchamiać wiele razy. Nie nadpisuje .env ani danych.
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
APP="${APP_DIR:-/srv/apps/kursdopolicji}"
PROXY="${PROXY_DIR:-/srv/proxy}"
log() { printf '\n\033[1;32m==> %s\033[0m\n' "$*"; }

command -v docker >/dev/null || { echo "Brak Dockera." >&2; exit 1; }
[[ -f "$PROXY/Caddyfile" ]] || { echo "Brak $PROXY/Caddyfile. Najpierw zainstaluj Caddy." >&2; exit 1; }
docker network inspect web >/dev/null 2>&1 || docker network create web

log "Pliki w $APP"
mkdir -p "$APP/data"
cp "$REPO/deploy/docker-compose.yml" "$APP/docker-compose.yml"
# Kontener działa jako użytkownik 1000 i musi zapisywać bazę.
[[ "$(stat -c %u "$APP/data")" == 1000 ]] || sudo chown -R 1000:1000 "$APP/data"
if [[ ! -f "$APP/.env" ]]; then
  cp "$REPO/deploy/.env.example" "$APP/.env"
  chmod 600 "$APP/.env"
fi

cd "$APP"
if [[ "${1:-}" == "--build" ]]; then
  log "Budowanie obrazu (kilka minut)"
  docker build -t kursdopolicji:local "$REPO"
  sed -i '/^APP_IMAGE=/d' .env
  echo 'APP_IMAGE=kursdopolicji:local' >> .env
else
  log "Pobieranie obrazu"
  sed -i '/^APP_IMAGE=/d' .env
  docker compose pull || {
    echo "Nie udało się pobrać obrazu. Zaloguj się tokenem z uprawnieniem read:packages:" >&2
    echo "  docker login ghcr.io -u kielbek" >&2
    echo "albo zbuduj na serwerze: bash $0 --build" >&2
    exit 1
  }
fi

log "Uruchamianie"
docker compose up -d
for _ in $(seq 1 30); do
  docker exec kursdopolicji wget -qO- http://127.0.0.1:4000/api/health >/dev/null 2>&1 && OK=1 && break
  sleep 1
done
[[ -n "${OK:-}" ]] || { docker compose logs --tail=30; echo "Aplikacja nie wstała." >&2; exit 1; }
docker compose logs --tail=5

if ! grep -q 'kursdopolicji:4000' "$PROXY/Caddyfile"; then
  log "Domena w Caddy"
  COPY="$PROXY/Caddyfile.przed-kursdopolicji"
  cp "$PROXY/Caddyfile" "$COPY"
  cat "$REPO/deploy/Caddyfile" >> "$PROXY/Caddyfile"
  if docker exec caddy caddy reload --config /etc/caddy/Caddyfile; then
    echo "Dodano. Poprzednia wersja: $COPY"
  else
    # Zapis do tego samego pliku, bo kontener ma podłączony właśnie ten.
    cat "$COPY" > "$PROXY/Caddyfile"
    echo "Caddy odrzucił zmianę, więc przywróciłem poprzedni plik. Inne strony działają bez zmian." >&2
    exit 1
  fi
fi

# Podmieniony plik (edytor, git) ma nowy numer, a działający kontener nadal czyta stary.
# Wtedy `caddy reload` się udaje, ale niczego nie zmienia. Pomaga dopiero restart.
if ! docker exec caddy cat /etc/caddy/Caddyfile | cmp -s - "$PROXY/Caddyfile"; then
  log "Caddy czyta starą wersję pliku, więc uruchamiam go ponownie"
  IMAGE="$(docker inspect -f '{{.Config.Image}}' caddy)"
  if docker run --rm --env-file "$PROXY/.env" -v "$PROXY/Caddyfile:/etc/caddy/Caddyfile:ro" \
    "$IMAGE" caddy validate --config /etc/caddy/Caddyfile; then
    docker restart caddy
  else
    echo "Plik $PROXY/Caddyfile ma błąd. Caddy działa dalej na starej wersji, ale bez nowej domeny." >&2
    exit 1
  fi
fi

log "Gotowe. Sprawdź https://kursdopolicji.pl"
echo "Klucze wpisz w $APP/.env, potem: cd $APP && docker compose up -d"
