import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getPayload } from 'payload';
import configPromise from '@payload-config';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY as string);
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

export async function POST(req: NextRequest) {
  const payload = await getPayload({ config: configPromise });
  let event: Stripe.Event;

  try {
    const buf = await req.text();
    const sig = req.headers.get('stripe-signature') as string;
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
  } catch (err: any) {
    console.error(`❌ Webhook Signature Error: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error` }, { status: 400 });
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const customerEmail = session.customer_details?.email;
    
    console.log(`💰 Payment received from ${customerEmail}`);

    try {
      // 1. Get raw items (ID + Quantity only) from Metadata
      const cartItemsMeta = session.metadata?.cart_content 
        ? JSON.parse(session.metadata.cart_content) 
        : [];
      
      if (!cartItemsMeta || cartItemsMeta.length === 0) {
        throw new Error("No cart items found in metadata.");
      }

      // 2. FETCH REAL PRODUCTS
      const productIds = cartItemsMeta.map((item: any) => item.id || item.productId);
      
      const dbProducts = await payload.find({
        collection: 'products',
        where: { id: { in: productIds } },
        limit: 100,
        depth: 1, // Ensure we get company data
      });

      // 3. Build the Order Items with REAL data
      const enrichedItems = [];
      let companyId: number | null = null; // Store the company ID for this order
      
      for (const itemMeta of cartItemsMeta) {
        // Handle String/Number ID mismatch
        const dbProduct = dbProducts.docs.find((p: any) => p.id == (itemMeta.id || itemMeta.productId));

        if (!dbProduct) {
             console.warn(`Product ID ${itemMeta.id} not found in DB, skipping.`);
             continue;
        }

        // --- NEW: Capture Company ID ---
        // We take the company from the first product we find.
        if (!companyId && dbProduct.company) {
            companyId = typeof dbProduct.company === 'object' 
                ? (dbProduct.company as any).id // If populated
                : dbProduct.company; // If ID only
        }
        // -------------------------------

        const quantity = itemMeta.quantity || 1;
        
        // --- TYPESCRIPT SAFE BLOCK LOOKUP ---
        const blocks = dbProduct.productType as any[]; 
        
        let price = 0;
        let purchaseDetailBlock: any = null;

        // A. Handle Simple Product
        const simpleBlock = blocks?.find((b: any) => b.blockType === 'simple');
        if (simpleBlock) {
             price = simpleBlock.price || 0;
             purchaseDetailBlock = {
                blockType: 'simpleItem', 
                quantity: quantity,
                sku: simpleBlock.sku || '',
             };
        }
        
        // B. Handle Weighted Product 
        const weightedBlock = blocks?.find((b: any) => b.blockType === 'weighted');
        if (weightedBlock && !simpleBlock) {
             price = weightedBlock.pricePerUnit || 0;
             purchaseDetailBlock = {
                blockType: 'weightedItem',
                weight: quantity, 
                unit: weightedBlock.unit || 'kg',
                sku: weightedBlock.sku || '',
             };
        }

        // C. Handle Variable Product (Logic can be added here if needed)

        if (!purchaseDetailBlock) {
            console.warn(`Product ${dbProduct.id} has no valid Simple/Weighted configuration.`);
            continue; 
        }

        enrichedItems.push({
             product: dbProduct.id,
             productName: dbProduct.name,
             price: price,
             quantity: quantity, 
             lineTotal: price * quantity,
             purchaseDetails: [purchaseDetailBlock], 
        });
      }

      if (enrichedItems.length === 0) {
        throw new Error("No valid items found to create order.");
      }

      // 4. Find or Create User
      let userId: number | string | null = null;
      if (customerEmail) {
        const existingUsers = await payload.find({
          collection: 'users',
          where: { email: { equals: customerEmail } },
          limit: 1,
        });

        if (existingUsers.docs.length > 0) {
          userId = existingUsers.docs[0].id;
        } else {
          const randomPassword = Math.random().toString(36).slice(-8) + 'Aa1!';
          const newUser = await payload.create({
            collection: 'users',
            data: {
              email: customerEmail,
              password: randomPassword, 
              name: session.customer_details?.name || 'Guest',
              // Link user to company if needed? Usually users are global or multi-tenant
            }
          });
          userId = newUser.id;
        }
      }

      // 5. Create Order
      const generatedOrderNumber = `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
      
      const newOrder = await payload.create({
        collection: 'orders',
        data: {
          orderNumber: generatedOrderNumber,
          orderedBy: userId as any, 
          // --- LINK ORDER TO COMPANY ---
          company: companyId as any, 
          // -----------------------------
          orderDate: new Date().toISOString(),
          stripeSessionId: session.id,
          total: session.amount_total ? session.amount_total / 100 : 0,
          status: 'paid',
          customerEmail: customerEmail,
          items: enrichedItems,
        }
      });

      console.log(`✅ Order created: ${newOrder.id} for Company: ${companyId}`);

      // 6. Deduct Stock
      for (const item of enrichedItems) {
        await deductStock(payload, item.product, item.quantity);
      }

    } catch (err: any) {
      console.error('❌ CRITICAL ORDER FAILURE:', err);
      if(err.data) console.error('Payload Validation:', JSON.stringify(err.data, null, 2));
      
      return NextResponse.json({ error: 'Order fulfillment failed' }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}

// Helper to deduct stock
async function deductStock(payload: any, productId: string | number, quantitySold: number) {
  try {
    const product = await payload.findByID({
        collection: 'products',
        id: productId,
    });
    if (!product) return;

    const blocks = product.productType as any[];

    const updatedProductType = blocks.map((block: any) => {
        if (block.blockType === 'simple' && typeof block.stock === 'number') {
            return { ...block, stock: Math.max(0, block.stock - quantitySold) };
        }
        return block;
    });

    await payload.update({
        collection: 'products',
        id: productId,
        data: { productType: updatedProductType }
    });
    console.log(`📉 Stock updated for product ${productId}`);
  } catch (e) {
    console.error(`Failed to update stock for ${productId}`, e);
  }
}