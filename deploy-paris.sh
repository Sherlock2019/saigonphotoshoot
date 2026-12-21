#!/usr/bin/env bash
# ./deploy-paris.sh            test, install in the free slot, check, switch (no downtime)
# ./deploy-paris.sh rollback   back to the previous version
# WITH_NHAM=1 ./deploy-paris.sh   also publish Nhâm's photos (only once the café has agreed)
set -euo pipefail
cd "$(dirname "$0")"
H=saigonphotoshoot.15-237-116-247.sslip.io
SSH="$HOME/mamaboon.sh"

if [ "${1:-}" != rollback ]; then
  node test.mjs
  T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
  cp -r server.mjs mail.mjs public "$T/"
  [ "${WITH_NHAM:-}" = 1 ] || rm -rf "$T/public/photos/nham"
  tar -C "$T" -czf - server.mjs mail.mjs public | $SSH 'cat > /tmp/sps-new.tgz'
fi

$SSH "sudo bash -s -- '$H' '${1:-deploy}'" <<'REMOTE'
set -euo pipefail
H=$1; MODE=$2; APP=/opt/saigon-photo-shoot; DATA=/var/lib/saigon-photo-shoot; ACME=/var/www/saigon-photo-shoot
UP=/etc/nginx/saigon-photo-shoot.port; SITE=/etc/nginx/sites-available/saigon-photo-shoot
ok() { for _ in $(seq 40); do curl -m 2 -fsS "http://127.0.0.1:$1/api/health" >/dev/null 2>&1 && curl -m 3 -fsS "http://127.0.0.1:$1/api/site" >/dev/null && return 0; sleep 0.25; done; return 1; }
to() { # switch nginx to a port; put the old setting back if nginx refuses it
  cp -p $UP $UP.old 2>/dev/null || true; echo "proxy_pass http://127.0.0.1:$1;" > $UP
  if nginx -t 2>/tmp/sps-nginx.log; then systemctl reload nginx; else cat /tmp/sps-nginx.log; [ -f $UP.old ] && mv $UP.old $UP; exit 1; fi; }
CUR=$(grep -oE '440[12]' $UP 2>/dev/null || true); NEW=4401; [ "$CUR" = 4401 ] && NEW=4402

if [ "$MODE" = rollback ]; then
  [ -n "$CUR" ] && [ -f $APP/$NEW/server.mjs ] || { echo "No previous version."; exit 1; }
  systemctl start saigon-photo-shoot@$NEW; ok $NEW || { echo "The previous version does not answer; nothing changed."; exit 1; }
  to $NEW; echo "Back on port $NEW."; exit 0
fi

id saigonphoto >/dev/null 2>&1 || useradd --system --home-dir $DATA --shell /usr/sbin/nologin saigonphoto
install -d -m 755 $APP $ACME; install -d -m 700 -o saigonphoto -g saigonphoto $DATA; install -d -m 700 /var/backups/saigon-photo-shoot
if [ -f $DATA/store.json ]; then tar -C $DATA -czf /var/backups/saigon-photo-shoot/$(date +%Y%m%d-%H%M%S).tgz .; ls -1t /var/backups/saigon-photo-shoot/*.tgz | tail -n +15 | xargs -r rm --; fi
cat > /etc/systemd/system/saigon-photo-shoot@.service <<U
[Unit]
Description=Saigon Photo Shoot, port %i
After=network.target
[Service]
User=saigonphoto
WorkingDirectory=$APP/%i
Environment=PORT=%i HOST=127.0.0.1 DATA_DIR=$DATA SITE_URL=https://$H
ExecStart=/usr/bin/node server.mjs
Restart=on-failure
Nice=5
MemoryMax=400M
NoNewPrivileges=yes
ProtectSystem=strict
ProtectHome=yes
PrivateTmp=yes
ReadWritePaths=$DATA
[Install]
WantedBy=multi-user.target
U
systemctl daemon-reload
systemctl stop saigon-photo-shoot@$NEW 2>/dev/null || true   # the idle slot, never the live one
rm -rf $APP/$NEW; mkdir $APP/$NEW; tar -xzf /tmp/sps-new.tgz -C $APP/$NEW --no-same-owner; rm /tmp/sps-new.tgz; chmod -R a+rX $APP/$NEW
systemctl enable -q --now saigon-photo-shoot@$NEW
ok $NEW || { journalctl -u saigon-photo-shoot@$NEW -n 20 --no-pager; systemctl disable -q --now saigon-photo-shoot@$NEW; echo "New version does not answer; nothing switched."; exit 1; }

if [ ! -f /etc/letsencrypt/live/$H/fullchain.pem ]; then
  printf 'server {\n listen 80; listen [::]:80;\n server_name %s;\n location ^~ /.well-known/acme-challenge/ { root %s; }\n location / { return 404; }\n}\n' $H $ACME > $SITE
  ln -sf $SITE /etc/nginx/sites-enabled/saigon-photo-shoot
  nginx -t 2>/tmp/sps-nginx.log || { cat /tmp/sps-nginx.log; rm /etc/nginx/sites-enabled/saigon-photo-shoot; exit 1; }
  systemctl reload nginx; sleep 1
  certbot certonly --webroot -w $ACME -d $H --non-interactive --quiet --deploy-hook 'systemctl reload nginx' || { rm /etc/nginx/sites-enabled/saigon-photo-shoot; systemctl reload nginx; echo "Certificate refused."; exit 1; }
fi
[ -f $UP ] || echo "proxy_pass http://127.0.0.1:$NEW;" > $UP
cat > $SITE.new <<N
# Saigon Photo Shoot, written by deploy-paris.sh
server {
    listen 80; listen [::]:80;
    server_name $H;
    location ^~ /.well-known/acme-challenge/ { root $ACME; }
    location / { return 301 https://\$host\$request_uri; }
}
server {
    listen 443 ssl; listen [::]:443 ssl;
    server_name $H;
    ssl_certificate /etc/letsencrypt/live/$H/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/$H/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    server_tokens off;
    add_header Strict-Transport-Security "max-age=31536000" always;
    client_max_body_size 13m;
    gzip on; gzip_types text/css text/javascript application/json;
    location / {
        include $UP;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }
}
N
cp -p $SITE $SITE.old; mv $SITE.new $SITE; ln -sf $SITE /etc/nginx/sites-enabled/saigon-photo-shoot
nginx -t 2>/tmp/sps-nginx.log || { cat /tmp/sps-nginx.log; mv $SITE.old $SITE; exit 1; }
rm -f $SITE.old; to $NEW
echo "Live on port $NEW. Previous: ${CUR:-none}."
REMOTE

[ "$(curl -m 10 -fsS "https://$H/api/health")" = '{"ok":true}' ] && echo "https://$H answers."
