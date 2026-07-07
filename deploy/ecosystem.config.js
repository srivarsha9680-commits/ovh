module.exports = {
    apps: [
        {
            name: 'invoice-app',
            script: 'server/src/app.js',
            cwd: '/var/www/ovh-invoice-app',
            env: {
                NODE_ENV: 'production',
                PORT: 3000
            }
        }
    ]
};
