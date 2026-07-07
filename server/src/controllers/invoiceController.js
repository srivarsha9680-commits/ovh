const crypto = require('crypto');
const config = require('../config');

exports.createInvoice = async (req, res) => {
    const { tenantId, userId } = req.session;
    const data = req.body;

    if (!config.databaseUrl) {
        return res.status(503).json({ error: 'Invoice storage is unavailable until a database is configured.' });
    }

    const client = await req.db.getClient();

    try {
        await client.query('BEGIN');

        let calculatedSubtotal = 0;
        const processedItems = data.items.map((item) => {
            const lineTotal = Math.round(parseFloat(item.quantity || 0) * parseFloat(item.unit_price || 0));
            calculatedSubtotal += lineTotal;
            return { ...item, line_total: lineTotal };
        });

        const calculatedTax = Math.round(calculatedSubtotal * ((parseFloat(data.tax_rate || 0)) / 100));
        const calculatedDiscount = data.discount_type === 'percentage'
            ? Math.round((calculatedSubtotal + calculatedTax) * ((parseFloat(data.discount_value || 0)) / 100))
            : Math.round((parseFloat(data.discount_value || 0)) * 100);

        const calculatedGrandTotal = calculatedSubtotal + calculatedTax - calculatedDiscount;

        if (
            Math.abs(calculatedSubtotal - (data.subtotal || 0)) > 1 ||
            Math.abs(calculatedTax - (data.tax_amount || 0)) > 1 ||
            Math.abs(calculatedDiscount - (data.discount_amount || 0)) > 1 ||
            Math.abs(calculatedGrandTotal - (data.grand_total || 0)) > 1
        ) {
            await client.query('ROLLBACK');
            return res.status(400).json({ error: 'Calculation mismatch detected.' });
        }

        const invoiceId = crypto.randomUUID();
        const prefixRes = await client.query('SELECT invoice_prefix FROM tenants WHERE id = $1', [tenantId]);
        const prefix = prefixRes.rows[0]?.invoice_prefix || 'INV';

        const maxNumRes = await client.query(
            `SELECT MAX(CAST(SPLIT_PART(invoice_number, '-', 3) AS INT)) as max_num FROM invoices WHERE tenant_id = $1`,
            [tenantId]
        );
        const nextNum = (maxNumRes.rows[0].max_num || 0) + 1;
        const invoiceNumber = `${prefix}-${new Date().getFullYear()}-${String(nextNum).padStart(5, '0')}`;

        await client.query(
            `INSERT INTO invoices (id, tenant_id, user_id, invoice_number, customer_name, customer_email, currency, subtotal, tax_rate, tax_amount, discount_type, discount_value, discount_amount, grand_total) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
            [invoiceId, tenantId, userId, invoiceNumber, data.customer_name, data.customer_email, data.currency, calculatedSubtotal, data.tax_rate, calculatedTax, data.discount_type, data.discount_value, calculatedDiscount, calculatedGrandTotal]
        );

        for (const item of processedItems) {
            await client.query(
                `INSERT INTO invoice_items (id, invoice_id, description, quantity, unit_price, line_total) VALUES ($1,$2,$3,$4,$5,$6)`,
                [crypto.randomUUID(), invoiceId, item.description, item.quantity, item.unit_price, item.line_total]
            );
        }

        await client.query('COMMIT');
        res.json({ success: true, invoice_id: invoiceId, invoice_number: invoiceNumber });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Failed to save invoice.' });
    } finally {
        client.release();
    }
};
