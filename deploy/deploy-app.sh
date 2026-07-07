#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/ovh-invoice-app}"

mkdir -p "$APP_DIR"
cd "$APP_DIR"

if [ -f "$APP_DIR/server/package.json" ]; then
  cd "$APP_DIR/server"
  npm install --omit=dev
fi

if [ -f "$APP_DIR/client/package.json" ]; then
  cd "$APP_DIR/client"
  npm install
  npm run build
fi

cd "$APP_DIR"
if [ -f "$APP_DIR/deploy/ecosystem.config.js" ]; then
  pm2 delete invoice-app >/dev/null 2>&1 || true
  pm2 start deploy/ecosystem.config.js --env production
  pm2 save
fi

systemctl reload nginx >/dev/null 2>&1 || true
