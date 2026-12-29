#!/usr/bin/env bash
# Wpisuje dane wydawcy do .env i uruchamia stronę z nowymi danymi.
#   bash ~/multiselect/deploy/scripts/dane.sh
# Dane zostają na serwerze. Będą widoczne w Kontakcie, regulaminie i polityce prywatności.
set -euo pipefail
APP="${APP_DIR:-/srv/apps/kursdopolicji}"
cd "$APP"
[[ -f .env ]] || { echo "Brak pliku $APP/.env" >&2; exit 1; }

now() { sed -n "s/^$1=//p" .env | tail -n 1; }
# Te znaki mają w pliku .env specjalne znaczenie.
ask() {
  local text
  while :; do
    read -r -p "$1: " text || exit 1
    text="$(printf '%s' "$text" | tr -s '[:space:]' ' ' | sed 's/^ //; s/ $//')"
    if [[ "$text" == *[\"\'\$\#\\\`]* ]]; then
      echo "  Bez cudzysłowów i znaków \$ # \\ \`"
    elif [[ -z "$text" && -z "${2:-}" ]]; then
      echo "  To pole jest wymagane."
    else
      ANSWER="${text:-${2:-}}"
      return
    fi
  done
}

echo "Te dane zobaczy każdy na stronie. Wpisz prawdziwe."
ask "Imię i nazwisko"
NAME="$ANSWER"
ask "Adres (ulica i numer, kod, miasto)"
OPERATOR="$NAME, $ANSWER"
MAIL="$(now CONTACT_EMAIL)"
while :; do
  ask "E-mail do kontaktu${MAIL:+ [Enter zostawia $MAIL]}" "$MAIL"
  [[ "$ANSWER" =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]] && break
  echo "  To nie wygląda na adres e-mail."
done
MAIL="$ANSWER"
PHONE="$(now CONTACT_PHONE)"
ask "Telefon, potrzebny do sprzedaży PRO${PHONE:+ [Enter zostawia $PHONE]}" "${PHONE:- }"
PHONE="${ANSWER# }"

printf '\nNa stronie będzie:\n  %s\n  %s\n  %s\n\n' "$OPERATOR" "$MAIL" "${PHONE:-(bez telefonu, sprzedaż wyłączona)}"
read -r -p "Zapisać? [t/N] " OK
[[ "$OK" =~ ^[tT]$ ]] || { echo "Nic nie zmieniono."; exit 0; }

# Kopia i nowy plik są tylko do odczytu dla właściciela, bo .env zawiera klucze.
umask 077
cp .env .env.przed-zmiana
{
  grep -vE '^(OPERATOR|CONTACT_EMAIL|CONTACT_PHONE)=' .env.przed-zmiana || true
  printf 'OPERATOR=%s\nCONTACT_EMAIL=%s\nCONTACT_PHONE=%s\n' "$OPERATOR" "$MAIL" "$PHONE"
} > .env.nowy
# Zapis do tego samego pliku zachowuje właściciela i uprawnienia.
cat .env.nowy > .env
rm .env.nowy

docker compose up -d
for _ in $(seq 1 30); do
  if docker exec kursdopolicji wget -qO- http://127.0.0.1:4000/api/health >/dev/null 2>&1; then
    rm .env.przed-zmiana
    echo "Gotowe. Sprawdź: https://kursdopolicji.pl/kontakt"
    exit 0
  fi
  sleep 1
done
echo "Strona nie wstała. Poprzednie ustawienia: $APP/.env.przed-zmiana" >&2
docker compose logs --tail=20 >&2
exit 1
