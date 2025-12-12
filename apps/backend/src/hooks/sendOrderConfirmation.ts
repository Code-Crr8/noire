import type { CollectionAfterChangeHook } from 'payload'

export const sendOrderConfirmation: CollectionAfterChangeHook = async ({
  doc, // The Order that was just created
  operation,
  req,
}) => {
  // Only send on 'create' action
  if (operation === 'create') {
    try {
      // 1. Format the Items HTML
      const itemsHtml = doc.items.map((item: any) => `
        <tr>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.productName}</td>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">${item.quantity}</td>
          <td style="padding: 10px; border-bottom: 1px solid #eee;">€${item.lineTotal.toFixed(2)}</td>
        </tr>
      `).join('');

      // 2. Send the Email
      req.payload.sendEmail({
        to: doc.customerEmail,
        subject: `Orderbevestiging #${doc.orderNumber}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #8F4C38;">Bedankt voor je bestelling!</h1>
            <p>Beste klant,</p>
            <p>We hebben je bestelling <strong>${doc.orderNumber}</strong> goed ontvangen.</p>
            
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
              </tbody>
            </table>

            <h3 style="text-align: right; margin-top: 20px;">Totaal: €${doc.total.toFixed(2)}</h3>
            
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