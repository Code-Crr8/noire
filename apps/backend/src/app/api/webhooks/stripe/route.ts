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
    console.error(`Webhook Error: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // Handle the event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const customerEmail = session.customer_details?.email;
    
    console.log(`💰 Payment received from ${customerEmail}`);

    try {
      const cartItems = session.metadata?.cart_content 
        ? JSON.parse(session.metadata.cart_content) 
        : [];
      
      const generatedOrderNumber = `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;

      // ---------------------------------------------------------
      // 1. FIND OR CREATE USER (Fixes the Type Error)
      // ---------------------------------------------------------
      let userId: number | string | null = null;

      if (customerEmail) {
        // A. Try to find existing user
        const existingUsers = await payload.find({
          collection: 'users',
          where: { email: { equals: customerEmail } },
          limit: 1,
        });

        if (existingUsers.docs.length > 0) {
          userId = existingUsers.docs[0].id;
        } else {
          // B. Create a new "Guest" user if not found
          // We generate a random password because they are paying as guest
          const randomPassword = Math.random().toString(36).slice(-8) + 'Aa1!';
          
          const newUser = await payload.create({
            collection: 'users',
            data: {
              email: customerEmail,
              password: randomPassword, 
              // name: session.customer_details?.name || 'Guest', // Uncomment if you have a name field
            }
          });
          userId = newUser.id;
        }
      }

      // If for some reason we still don't have a user (shouldn't happen with email),
      // we might need to handle it or throw error depending on if 'orderedBy' is required in Schema.
      if (!userId) {
        console.error("Could not determine user for order");
        // Optional: throw new Error("User required");
      }

      // ---------------------------------------------------------
      // 2. CREATE ORDER
      // ---------------------------------------------------------
      const newOrder = await payload.create({
        collection: 'orders',
        data: {
          orderNumber: generatedOrderNumber,
          // usage of 'as any' here handles both Number (SQL) and String (Mongo) ID types safely
          orderedBy: userId as any, 
          orderDate: new Date().toISOString(),
          stripeSessionId: session.id,
          total: session.amount_total ? session.amount_total / 100 : 0,
          status: 'paid', // Ensure 'paid' is a valid option in your Orders 'status' field
          customerEmail: customerEmail,
          items: cartItems.map((item: any) => ({
             product: item.id, // Ensure this matches what you sent in metadata
             productName: item.productName || 'Unknown Product', // Fallback
             price: item.price,
             lineTotal: (item.price || 0) * (item.quantity || 1),
             purchaseDetails: [{
                blockType: 'simpleItem', 
                quantity: item.quantity,
                sku: item.sku,
             }]
          }))
        }
      });

      console.log(`✅ Order created: ${newOrder.id}`);

      // 3. Deduct Stock
      for (const item of cartItems) {
        await deductStock(payload, item.id, item.quantity);
      }

    } catch (err) {
      console.error('Error fulfilling order:', err);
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

    const updatedProductType = product.productType.map((block: any) => {
        if (block.blockType === 'simple' && typeof block.stock === 'number') {
            return { ...block, stock: Math.max(0, block.stock - quantitySold) };
        }
        // Logic for variable products could go here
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