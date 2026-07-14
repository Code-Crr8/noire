import type { CollectionAfterChangeHook } from 'payload'

export const sendOrderConfirmation: CollectionAfterChangeHook = async ({
  doc,
  operation,
  req,
}) => {
  if (operation === 'create') {
    try {
      const itemsHtml = doc.items.map((item: any) => {
        // 1. Try to find quantity at the root (New Schema)
        let finalQty = item.quantity;

        // 2. If missing, look inside purchaseDetails (Old Schema / Weighted items)
        if (finalQty === undefined || finalQty === null) {
            if (item.purchaseDetails && item.purchaseDetails.length > 0) {
                const details = item.purchaseDetails[0];
                // Check for 'quantity' (Simple items) or 'weight' (Weighted items)
                finalQty = details.quantity || details.weight;
            }
        }

        // 3. Absolute fallback
        if (!finalQty) finalQty = 1;

        console.log(`Email Logic: Product ${item.productName} -> Qty found: ${finalQty}`);

        return `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.productName}</td>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">${finalQty}</td>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">€${item.lineTotal.toFixed(2)}</td>
        </tr>
      `}).join('');

      const appUrl = process.env.NEXT_PUBLIC_SERVER_URL || process.env.PAYLOAD_PUBLIC_SERVER_URL || 'http://localhost:3000';
      const shippingMethodName = doc.shippingMethod?.name || doc.shippingMethod?.serviceLevel || doc.shippingMethod?.methodId || 'Verzending';
      const shippingPrice = doc.shippingMethod?.price ? `€${Number(doc.shippingMethod.price).toFixed(2)}` : '€0.00';
      const address = doc.shippingAddress ? [
        doc.shippingAddress.street,
        `${doc.shippingAddress.postalCode || ''} ${doc.shippingAddress.city || ''}`.trim(),
        [doc.shippingAddress.state, doc.shippingAddress.country].filter(Boolean).join(', '),
      ].filter(Boolean).join('<br/>') : 'Geen afleveradres beschikbaar.';

      req.payload.sendEmail({
        to: doc.customerEmail,
        subject: `Orderbevestiging #${doc.orderNumber}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #8F4C38;">Bedankt voor je bestelling!</h1>
            <p>Beste klant,</p>
            <p>We hebben je bestelling <strong>${doc.orderNumber}</strong> goed ontvangen.</p>

            <h3>Afleveradres</h3>
            <p style="margin-top: 0;">${address}</p>

            <h3>Verzendmethode</h3>
            <p style="margin-top: 0;">${shippingMethodName} - ${shippingPrice}</p>

            <h3>Overzicht</h3>
            <table style="width: 100%; border-collapse: collapse; text-align: left;">
              <thead>
                <tr style="background: #f9f9f9;">
                  <th style="padding: 10px;">Product</th>
                  <th style="padding: 10px;">Aantal</th>
                  <th style="padding: 10px;">Totaal</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;"></td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee; font-weight: bold;">Verzending</td>
                  <td style="padding: 10px; border-bottom: 1px solid #eee;">${shippingPrice}</td>
                </tr>
              </tbody>
            </table>

            <h3 style="text-align: right; margin-top: 20px;">Totaal: €${doc.total.toFixed(2)}</h3>
            <p style="margin-top: 30px;">Bekijk je bestelling hier: <a href="${appUrl}/orders" style="color: #8F4C38;">${appUrl}/orders</a></p>
            <hr style="border: 0; border-top: 1px solid #eee; margin: 30px 0;" />
            <p style="font-size: 12px; color: #888;">Cuisine Clement</p>
          </div>
        `,
      });
      console.log(`📧 Email sent to ${doc.customerEmail}`);
    } catch (err) {
      console.error('Failed to send order email:', err);
    }
  }
  return doc;
}