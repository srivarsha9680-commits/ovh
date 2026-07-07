import React, { useEffect, useMemo, useState } from 'react';
import { calculateTotals, formatCents } from '../utils/calculations';

export default function InvoiceForm() {
    const [customerName, setCustomerName] = useState('');
    const [items, setItems] = useState([{ desc: '', qty: 1, price: 0 }]);
    const [taxRate, setTaxRate] = useState(0);
    const [discountType, setDiscountType] = useState('percentage');
    const [discountValue, setDiscountValue] = useState(0);
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [csrfToken, setCsrfToken] = useState('');

    useEffect(() => {
        fetch('/api/csrf-token', { credentials: 'include' })
            .then((res) => res.json())
            .then((data) => setCsrfToken(data.csrfToken || ''))
            .catch(() => setCsrfToken(''));
    }, []);

    const totals = useMemo(() => calculateTotals(items, taxRate, discountType, discountValue), [items, taxRate, discountType, discountValue]);

    const addItem = () => setItems([...items, { desc: '', qty: 1, price: 0 }]);

    const handleItemChange = (index, field, value) => {
        const nextItems = [...items];
        nextItems[index][field] = value;
        setItems(nextItems);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSaving(true);
        setMessage('');

        const payload = {
            customer_name: customerName,
            customer_email: 'customer@example.com',
            currency: 'USD',
            tax_rate: parseFloat(taxRate),
            discount_type: discountType,
            discount_value: parseFloat(discountValue),
            subtotal: totals.subtotalCents,
            tax_amount: totals.taxCents,
            discount_amount: totals.discountCents,
            grand_total: totals.grandTotalCents,
            items: totals.processedItems.map((item) => ({
                description: item.desc,
                quantity: parseFloat(item.qty),
                unit_price: Math.round(parseFloat(item.price) * 100)
            }))
        };

        try {
            const res = await fetch('/api/invoices', {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-Token': csrfToken
                },
                body: JSON.stringify(payload)
            });
            const data = await res.json();
            if (data.success) {
                setMessage(`Saved! ${data.invoice_number}`);
            } else {
                setMessage(`Error: ${data.error}`);
            }
        } catch (err) {
            setMessage('Network error while saving invoice.');
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <form className="invoice-form" onSubmit={handleSubmit}>
            <div className="field-grid">
                <label className="field">
                    <span className="field-label">Customer name</span>
                    <input
                        className="field-input"
                        type="text"
                        placeholder="Enter customer name"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        required
                    />
                </label>
            </div>

            <div className="table-card">
                <table>
                    <thead>
                        <tr>
                            <th>Description</th>
                            <th>Qty</th>
                            <th>Price</th>
                            <th>Total</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map((item, index) => (
                            <tr key={index}>
                                <td>
                                    <input className="field-input" value={item.desc} onChange={(e) => handleItemChange(index, 'desc', e.target.value)} required placeholder="Service or product" />
                                </td>
                                <td>
                                    <input className="field-input" type="number" value={item.qty} onChange={(e) => handleItemChange(index, 'qty', e.target.value)} step="0.01" min="0.01" />
                                </td>
                                <td>
                                    <input className="field-input" type="number" value={item.price} onChange={(e) => handleItemChange(index, 'price', e.target.value)} step="0.01" min="0" />
                                </td>
                                <td>${formatCents(totals.processedItems[index]?.lineTotalCents || 0)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="action-row">
                <button type="button" className="secondary-button" onClick={addItem}>+ Add Item</button>
            </div>

            <div className="field-grid">
                <label className="field">
                    <span className="field-label">Tax rate (%)</span>
                    <input className="field-input" type="number" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} step="0.01" />
                </label>

                <label className="field">
                    <span className="field-label">Discount type</span>
                    <select className="field-select" value={discountType} onChange={(e) => setDiscountType(e.target.value)}>
                        <option value="percentage">Percentage</option>
                        <option value="fixed">Fixed</option>
                    </select>
                </label>

                <label className="field">
                    <span className="field-label">Discount value</span>
                    <input className="field-input" type="number" value={discountValue} onChange={(e) => setDiscountValue(e.target.value)} step="0.01" />
                </label>
            </div>

            <div className="summary-card">
                <p>Subtotal: ${formatCents(totals.subtotalCents)}</p>
                <p>Tax: ${formatCents(totals.taxCents)}</p>
                <p>Discount: ${formatCents(totals.discountCents)}</p>
                <h3>Total: ${formatCents(totals.grandTotalCents)}</h3>
            </div>

            <div className="action-row">
                <button type="submit" className="primary-button" disabled={isSaving}>
                    {isSaving ? 'Saving...' : 'Save Invoice'}
                </button>
            </div>

            {message ? <div className={`message-banner ${message.startsWith('Error') ? 'message-error' : 'message-success'}`}>{message}</div> : null}
        </form>
    );
}
