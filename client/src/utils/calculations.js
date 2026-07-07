export const calculateTotals = (items, taxRate, discountType, discountValue) => {
    let subtotalCents = 0;
    const processedItems = items.map((item) => {
        const priceCents = Math.round((parseFloat(item.price) || 0) * 100);
        const lineTotalCents = Math.round((parseFloat(item.qty) || 0) * priceCents);
        subtotalCents += lineTotalCents;
        return { ...item, lineTotalCents };
    });

    const taxCents = Math.round(subtotalCents * ((parseFloat(taxRate) || 0) / 100));
    const discountCents = discountType === 'percentage'
        ? Math.round((subtotalCents + taxCents) * ((parseFloat(discountValue) || 0) / 100))
        : Math.round((parseFloat(discountValue) || 0) * 100);

    const grandTotalCents = subtotalCents + taxCents - discountCents;

    return { subtotalCents, taxCents, discountCents, grandTotalCents, processedItems };
};

export const formatCents = (cents) => (cents / 100).toFixed(2);
