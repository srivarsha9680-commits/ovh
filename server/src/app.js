const express = require('express');
const cors = require('cors');
const path = require('path');
const cookieParser = require('cookie-parser');
const config = require('./config');
const tenantMiddleware = require('./middleware/tenant');
const authMiddleware = require('./middleware/auth');
const { securityMiddleware, csrfProtection } = require('./middleware/security');
const { createInvoice } = require('./controllers/invoiceController');
const db = require('./db');

const app = express();
const port = config.port;

app.disable('x-powered-by');
app.set('trust proxy', 1);
app.use(cors({ origin: true, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use((req, res, next) => {
    req.session = {
        tenantId: config.tenantId,
        userId: config.userId
    };
    next();
});
app.use(securityMiddleware);
app.use(authMiddleware);

app.get('/api/health', async (req, res) => {
    try {
        await db.query('SELECT 1');
        res.json({ ok: true, env: config.nodeEnv, database: 'connected' });
    } catch (error) {
        res.status(503).json({ ok: false, env: config.nodeEnv, database: 'disconnected', error: 'Database unavailable' });
    }
});
app.get('/api/csrf-token', csrfProtection, (req, res) => res.json({ csrfToken: req.csrfToken() }));
app.post('/api/invoices', csrfProtection, tenantMiddleware, createInvoice);

app.use(express.static(path.join(__dirname, '../../client/dist')));
app.get(/^(?!\/api).*/, (req, res) => {
    res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
});

app.use((err, req, res, next) => {
    if (err.code === 'EBADCSRFTOKEN') {
        return res.status(403).json({ error: 'Invalid CSRF token' });
    }
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
});

if (require.main === module) {
    app.listen(port, () => {
        console.log(`App listening on http://localhost:${port}`);
    });
}

module.exports = { app };
