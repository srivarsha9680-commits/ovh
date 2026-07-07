#!/usr/bin/env bash
set -euo pipefail

APP_DIR="${APP_DIR:-/var/www/ovh-invoice-app}"
NODE_VERSION="20"
DB_USER="${DB_USER:-appuser}"
DB_PASSWORD="${DB_PASSWORD:-strongpassword}"
DB_NAME="${DB_NAME:-invoices}"
DOMAIN_NAME="${DOMAIN_NAME:-your-domain.com}"

export DEBIAN_FRONTEND=noninteractive

apt-get update
apt-get install -y nginx postgresql postgresql-contrib curl git ca-certificates gnupg certbot python3-certbot-nginx

curl -fsSL "https://deb.nodesource.com/setup_${NODE_VERSION}.x" | bash -
apt-get install -y nodejs
npm install -g pm2

mkdir -p "$APP_DIR/server" "$APP_DIR/client" "$APP_DIR/deploy"

cat > "$APP_DIR/server/.env" <<EOF
PORT=3000
NODE_ENV=production
DATABASE_URL=postgres://$DB_USER:$DB_PASSWORD@127.0.0.1:5432/$DB_NAME
API_KEY=$(openssl rand -hex 24)
TENANT_ID=demo-tenant
USER_ID=demo-user
EOF

cat > /etc/nginx/sites-available/ovh-invoice-app <<EOF
server {
    listen 80;
    server_name $DOMAIN_NAME;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

ln -sfn /etc/nginx/sites-available/ovh-invoice-app /etc/nginx/sites-enabled/ovh-invoice-app
rm -f /etc/nginx/sites-enabled/default
systemctl restart nginx

runuser -u postgres -- psql -c "DO \\$\\$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '$DB_USER') THEN CREATE ROLE $DB_USER LOGIN PASSWORD '$DB_PASSWORD'; END IF; END \\$\\$;"
runuser -u postgres -- psql -c "SELECT 'CREATE DATABASE $DB_NAME OWNER $DB_USER' WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = '$DB_NAME')\\gexec"

cat > /tmp/postgres-setup.sql <<'EOFSQL'
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE TABLE IF NOT EXISTS tenants (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(255) NOT NULL,
  subdomain VARCHAR(63) UNIQUE NOT NULL,
  invoice_prefix VARCHAR(10) DEFAULT 'INV',
  created_at TIMESTAMPTZ DEFAULT NOW()
);
EOFSQL

runuser -u postgres -- psql -d "$DB_NAME" -f /tmp/postgres-setup.sql

printf '\nVPS setup complete. Upload the project files into %s and then run:\n' "$APP_DIR"
printf 'cd %s/server && npm install --omit=dev\n' "$APP_DIR"
printf 'cd %s/client && npm install && npm run build\n' "$APP_DIR"
printf 'cd %s && bash deploy/deploy-app.sh\n' "$APP_DIR"
