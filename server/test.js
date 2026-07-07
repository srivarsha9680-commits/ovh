const { app } = require('./src/app');
const http = require('http');

function request(options, body) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => { data += chunk; });
            res.on('end', () => resolve({ statusCode: res.statusCode, body: data, headers: res.headers }));
        });

        req.on('error', reject);
        if (body) req.write(body);
        req.end();
    });
}

(async () => {
    const server = app.listen(0);
    const { port } = server.address();

    try {
        const healthRes = await request({ hostname: '127.0.0.1', port, path: '/api/health', method: 'GET' });
        console.log(`status=${healthRes.statusCode}`);
        console.log(healthRes.body);

        const csrfRes = await request({ hostname: '127.0.0.1', port, path: '/api/csrf-token', method: 'GET' });
        const csrfData = JSON.parse(csrfRes.body);
        const csrfCookie = csrfRes.headers['set-cookie']?.[0]?.split(';')[0] || '';

        const invoiceRes = await request({
            hostname: '127.0.0.1',
            port,
            path: '/api/invoices',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'X-CSRF-Token': csrfData.csrfToken,
                Cookie: csrfCookie
            }
        }, JSON.stringify({
            customer_name: 'Acme Corp',
            customer_email: 'billing@example.com',
            currency: 'USD',
            tax_rate: 0,
            discount_type: 'percentage',
            discount_value: 0,
            subtotal: 10000,
            tax_amount: 0,
            discount_amount: 0,
            grand_total: 10000,
            items: [{ description: 'Consulting', quantity: 1, unit_price: 10000 }]
        }));

        console.log(`invoiceStatus=${invoiceRes.statusCode}`);
        console.log(invoiceRes.body);

        if (healthRes.statusCode !== 503) {
            throw new Error('Health endpoint should signal database unavailability when not configured.');
        }

        if (invoiceRes.statusCode !== 503) {
            throw new Error('Invoice creation should fail safely when the database is not configured.');
        }
    } catch (err) {
        console.error(err);
        server.close();
        process.exit(1);
    }

    server.close();
})();
