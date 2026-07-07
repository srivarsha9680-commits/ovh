# OVH Invoice App

This project now includes a deployment-ready Node/React invoice app with:

- React frontend
- Express backend
- CSRF protection and rate limiting
- PM2 and Nginx deployment templates
- PostgreSQL bootstrap SQL

## Local development

1. Install dependencies:
   - `cd server && npm install`
   - `cd client && npm install`
2. Build the frontend:
   - `cd client && npm run build`
3. Start the backend:
   - `cd server && node src/app.js`

## VPS deployment

1. Copy the deployment files to your server.
2. Run the setup script:
   - `bash deploy/vps-setup.sh`
3. Upload the app files to `/var/www/ovh-invoice-app`.
4. Install dependencies there and start with PM2:
   - `cd /var/www/ovh-invoice-app/server && npm install`
   - `cd /var/www/ovh-invoice-app/client && npm install && npm run build`
   - `cd /var/www/ovh-invoice-app && pm2 start deploy/ecosystem.config.js`

## PostgreSQL

Apply the schema with:

```bash
psql -U appuser -d invoices -f deploy/postgres-setup.sql
```
