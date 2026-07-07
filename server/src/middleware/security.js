const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const csrf = require('csurf');

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 200,
    standardHeaders: true,
    legacyHeaders: false
});

const csrfProtection = csrf({
    cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production'
    }
});

const securityMiddleware = [
    helmet(),
    limiter
];

module.exports = { securityMiddleware, csrfProtection };
