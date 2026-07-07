const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });

module.exports = {
    port: parseInt(process.env.PORT || '3000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    databaseUrl: process.env.DATABASE_URL || '',
    apiKey: process.env.API_KEY || '',
    tenantId: process.env.TENANT_ID || 'demo-tenant',
    userId: process.env.USER_ID || 'demo-user'
};
