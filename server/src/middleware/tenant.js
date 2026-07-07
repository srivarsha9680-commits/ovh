const db = require('../db');

module.exports = (req, res, next) => {
    if (!req.session?.tenantId) {
        return res.status(401).json({ error: 'Unauthorized: No tenant context.' });
    }

    req.db = {
        query: async (text, params = []) => {
            if (
                !params.includes(req.session.tenantId) &&
                (text.toUpperCase().includes('SELECT') || text.toUpperCase().includes('UPDATE') || text.toUpperCase().includes('DELETE'))
            ) {
                throw new Error('Security Violation: Tenant ID missing from query parameters.');
            }
            return db.query(text, params);
        },
        getClient: () => db.connect()
    };

    next();
};
