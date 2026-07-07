# Production-ready invoice app

## Local development

1. Copy `.env.example` to `.env` and update values.
2. Install dependencies:
   - `cd server && npm install`
   - `cd client && npm install`
3. Build the frontend:
   - `cd client && npm run build`
4. Start the backend:
   - `cd server && node src/app.js`

## Production deployment notes

- Run behind Nginx with SSL termination.
- Use PM2 or systemd to keep the backend alive.
- Set `NODE_ENV=production` and provide a real `DATABASE_URL`.
- Keep secrets in environment variables, not in source code.
