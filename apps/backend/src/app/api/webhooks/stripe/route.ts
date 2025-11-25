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
      // 1. Get raw items
      const cartItemsMeta = session.metadata?.cart_content 
        ? JSON.parse(session.metadata.cart_content) 
        : [];
      
      // 2. FETCH REAL PRODUCTS
      const productIds = cartItemsMeta.map((item: any) => item.id || item.productId);
      
      const dbProducts = await payload.find({
        collection: 'products',
        where: { id: { in: productIds } },
        limit: 100,
      });

      // 3. Build the Order Items with REAL data
      const enrichedItems = [];
      
      for (const itemMeta of cartItemsMeta) {
        // Handle String/Number ID mismatch
        const dbProduct = dbProducts.docs.find((p: any) => p.id == (itemMeta.id || itemMeta.productId));

        if (!dbProduct) {
             console.warn(`Product ID ${itemMeta.id} not found in DB, skipping.`);
             continue;
        }

        const quantity = itemMeta.quantity || 1;
        
        // --- TYPESCRIPT FIX START ---
        // We cast the blocks array to 'any' so TS doesn't complain about union types
        const blocks = dbProduct.productType as any[]; 
        
        let price = 0;
        let purchaseDetailBlock: any = null;

        // A. Handle Simple Product
        const simpleBlock = blocks?.find((b: any) => b.blockType === 'simple');
        if (simpleBlock) {
             price = simpleBlock.price || 0;
             
             // Create the specific "simpleItem" block for the Order
             purchaseDetailBlock = {
                blockType: 'simpleItem', // This string must match Payload Order Schema
                quantity: quantity,
                sku: simpleBlock.sku || '',
             };
        }
        
        // B. Handle Weighted Product (If you use them)
        const weightedBlock = blocks?.find((b: any) => b.blockType === 'weighted');
        if (weightedBlock && !simpleBlock) {
             price = weightedBlock.pricePerUnit || 0; // Or calculate total based on weight
             
             purchaseDetailBlock = {
                blockType: 'weightedItem',
                weight: quantity, // Assuming quantity passed is weight
                unit: weightedBlock.unit || 'kg',
                sku: weightedBlock.sku || '',
             };
        }

        // Check if we found a valid block configuration
        if (!purchaseDetailBlock) {
            console.warn(`Product ${dbProduct.id} has no valid Simple or Weighted block configuration.`);
            continue; 
        }
        // --- TYPESCRIPT FIX END ---

        enrichedItems.push({
             product: dbProduct.id,
             productName: dbProduct.name,
             price: price,
             quantity: quantity, // This is required by the TS error you saw
             lineTotal: price * quantity,
             purchaseDetails: [purchaseDetailBlock], // Array of blocks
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
          orderDate: new Date().toISOString(),
          stripeSessionId: session.id,
          total: session.amount_total ? session.amount_total / 100 : 0,
          status: 'paid',
          customerEmail: customerEmail,
          items: enrichedItems,
        }
      });

      console.log(`✅ Order created: ${newOrder.id}`);

      // 6. Deduct Stock (Simple products only for now)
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

    const blocks = product.productType as any[]; // Cast to any[] to avoid union errors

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