#!/usr/bin/env bash
# Aspire — установка на свой сервер (Ubuntu 22.04 / 24.04, Debian 12) одной командой:
#   curl -fsSL https://raw.githubusercontent.com/aaaaaassdcewd/aspire-mentors/main/deploy/install.sh | sudo bash
# Со своим доменом (сайт откроется по https):
#   curl -fsSL https://raw.githubusercontent.com/aaaaaassdcewd/aspire-mentors/main/deploy/install.sh | sudo DOMAIN=aspire.kz bash
# Повторный запуск той же команды обновляет сайт; база данных и пароль сохраняются.
set -euo pipefail

REPO="https://github.com/aaaaaassdcewd/aspire-mentors.git"
DIR="/opt/aspire"
PORT=3000
DOMAIN="${DOMAIN:-}"

say() { printf '\n\033[1;34m==> %s\033[0m\n' "$*"; }
[ "$(id -u)" -eq 0 ] || { echo "Запустите через sudo (см. команду в начале файла)."; exit 1; }
export DEBIAN_FRONTEND=noninteractive

say "1/6 Обновляю систему и ставлю нужные программы"
apt-get update -y
apt-get install -y curl git ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https

say "2/6 Ставлю Node.js 22"
if ! command -v node >/dev/null 2>&1 || [ "$(node -p 'process.versions.node.split(".")[0]')" -lt 18 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi
node -v

say "3/6 Скачиваю сайт"
id aspire >/dev/null 2>&1 || useradd --system --home "$DIR" --shell /usr/sbin/nologin aspire
if [ -d "$DIR/.git" ]; then
  git -c safe.directory="$DIR" -C "$DIR" fetch --depth 1 origin main
  git -c safe.directory="$DIR" -C "$DIR" reset --hard origin/main
else
  rm -rf "$DIR.tmp"; git clone --depth 1 "$REPO" "$DIR.tmp"
  mkdir -p "$DIR"; cp -a "$DIR.tmp/." "$DIR/"; rm -rf "$DIR.tmp"
fi
mkdir -p "$DIR/data"

# настройки: порт, https, пароль админа (создаётся один раз и больше не меняется скриптом)
HTTPS=false; [ -n "$DOMAIN" ] && HTTPS=true
if [ ! -f "$DIR/config.json" ]; then
  PASS="Aspire-$(head -c 9 /dev/urandom | base64 | tr -dc 'A-Za-z0-9' | head -c 10)"
  SECRET="$(head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n')"
  printf '{\n  "port": %s,\n  "adminPassword": "%s",\n  "sessionSecret": "%s",\n  "https": %s\n}\n' "$PORT" "$PASS" "$SECRET" "$HTTPS" > "$DIR/config.json"
else
  node -e "const f='$DIR/config.json',c=JSON.parse(require('fs').readFileSync(f));c.https=$HTTPS;c.port=c.port||$PORT;require('fs').writeFileSync(f,JSON.stringify(c,null,2))"
fi
chown -R aspire:aspire "$DIR"
chmod 600 "$DIR/config.json"

say "4/6 Включаю автозапуск сайта"
cat > /etc/systemd/system/aspire.service <<UNIT
[Unit]
Description=Aspire mentors site
After=network.target

[Service]
User=aspire
WorkingDirectory=$DIR
ExecStart=$(command -v node) $DIR/server.js
Restart=always
RestartSec=3
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable aspire >/dev/null 2>&1
systemctl restart aspire

say "5/6 Ставлю Caddy (веб-сервер, сам выпускает https-сертификат)"
if ! command -v caddy >/dev/null 2>&1; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y && apt-get install -y caddy
fi
if [ -n "$DOMAIN" ]; then
  printf '%s, www.%s {\n  encode gzip\n  reverse_proxy localhost:%s\n}\n' "$DOMAIN" "$DOMAIN" "$PORT" > /etc/caddy/Caddyfile
else
  printf ':80 {\n  encode gzip\n  reverse_proxy localhost:%s\n}\n' "$PORT" > /etc/caddy/Caddyfile
fi
systemctl enable caddy >/dev/null 2>&1
systemctl restart caddy

say "6/6 Открываю порты"
if command -v ufw >/dev/null 2>&1 && ufw status | grep -q active; then ufw allow 22/tcp; ufw allow 80/tcp; ufw allow 443/tcp; fi

sleep 2
IP="$(curl -fsS4 --max-time 5 https://api.ipify.org 2>/dev/null || hostname -I | awk '{print $1}')"
PASS_NOW="$(node -p "require('$DIR/config.json').adminPassword")"
if systemctl is-active --quiet aspire && curl -fsS --max-time 5 "http://localhost:$PORT/api/stats" >/dev/null; then
  echo
  echo "=============================================="
  echo "  Готово! Сайт Aspire работает."
  if [ -n "$DOMAIN" ]; then
    echo "  Адрес:  https://$DOMAIN"
    echo "  (в настройках домена A-запись должна указывать на $IP)"
  else
    echo "  Адрес:  http://$IP"
  fi
  echo "  Админ:  логин admin, пароль $PASS_NOW"
  echo "  База данных: $DIR/data"
  echo "  Обновить сайт: запустите эту же команду ещё раз."
  echo "=============================================="
else
  echo "Сайт не запустился. Пришлите вывод команды:  journalctl -u aspire -n 50 --no-pager"
  exit 1
fi
