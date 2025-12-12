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
    
    // Validate that the request actually came from Stripe
    event = stripe.webhooks.constructEvent(buf, sig, webhookSecret);
  } catch (err: any) {
    console.error(`❌ Webhook Signature Error: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  // Handle the event
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session;
    const customerEmail = session.customer_details?.email;
    
    console.log(`💰 Payment received from ${customerEmail}`);

    try {
      // 1. Get raw items from Metadata
      const cartItemsMeta = session.metadata?.cart_content 
        ? JSON.parse(session.metadata.cart_content) 
        : [];
      
      if (!cartItemsMeta || cartItemsMeta.length === 0) {
        throw new Error("No cart items found in metadata.");
      }

      // 2. Fetch Real Products from DB
      const productIds = cartItemsMeta.map((item: any) => item.id || item.productId);
      
      const dbProducts = await payload.find({
        collection: 'products',
        where: { id: { in: productIds } },
        limit: 100,
        depth: 1, 
      });

      // 3. Build Order Items & Find Company
      const enrichedItems = [];
      let companyId: number | null = null; 
      
      for (const itemMeta of cartItemsMeta) {
        const dbProduct = dbProducts.docs.find((p: any) => p.id == (itemMeta.id || itemMeta.productId));

        if (!dbProduct) {
             console.warn(`Product ID ${itemMeta.id} not found in DB, skipping.`);
             continue;
        }

        // Capture Company ID from the first product
        if (!companyId && dbProduct.company) {
            companyId = typeof dbProduct.company === 'object' 
                ? (dbProduct.company as any).id 
                : dbProduct.company; 
        }

        const quantity = itemMeta.quantity || 1;
        const blocks = dbProduct.productType as any[]; 
        
        let price = 0;
        let purchaseDetailBlock: any = null;

        // Simple Product Logic
        const simpleBlock = blocks?.find((b: any) => b.blockType === 'simple');
        if (simpleBlock) {
             price = simpleBlock.price || 0;
             purchaseDetailBlock = {
                blockType: 'simpleItem', 
                quantity: quantity,
                sku: simpleBlock.sku || '',
             };
        }
        
        // Weighted Product Logic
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

        if (!purchaseDetailBlock) continue; 

        enrichedItems.push({
             product: dbProduct.id,
             productName: dbProduct.name,
             price: price,
             quantity: quantity, 
             lineTotal: price * quantity,
             purchaseDetails: [purchaseDetailBlock], 
        });
      }

      if (enrichedItems.length === 0) throw new Error("No valid items found.");

// 4. Find or Create User
      let userId: number | string | null = null;
      
      if (customerEmail) {
        // Normalize email to prevent Case-Sensitive duplicates (e.g. Test@Gmail.com vs test@gmail.com)
        const normalizedEmail = customerEmail.toLowerCase();

        const existingUsers = await payload.find({
          collection: 'users',
          where: { email: { equals: normalizedEmail } },
          limit: 1,
          overrideAccess: true, // <--- CRITICAL: Allows webhook to "see" existing users
        });

        if (existingUsers.docs.length > 0) {
          userId = existingUsers.docs[0].id;
          console.log(`👤 Found existing user: ${userId}`);
        } else {
          console.log(`👤 User not found, creating new user for ${normalizedEmail}...`);
          try {
            const randomPassword = Math.random().toString(36).slice(-8) + 'Aa1!';
            const newUser = await payload.create({
              collection: 'users',
              data: {
                email: normalizedEmail,
                password: randomPassword, 
                name: session.customer_details?.name || 'Guest',
              },
              overrideAccess: true, // <--- Ensure we have permission to create
            });
            userId = newUser.id;
          } catch (createError: any) {
            // Fallback: If creation failed because of a race condition (user created ms ago), try finding again
            console.warn("⚠️ User creation failed (likely duplicate), trying to find again...");
            const retryUser = await payload.find({
                collection: 'users',
                where: { email: { equals: normalizedEmail } },
                limit: 1,
                overrideAccess: true,
            });
            if (retryUser.docs.length > 0) {
                userId = retryUser.docs[0].id;
            } else {
                throw createError; // Real error
            }
          }
        }
      }

      // 5. Create Order
      const newOrder = await payload.create({
        collection: 'orders',
        data: {
          orderNumber: `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          orderedBy: userId as any, 
          company: companyId as any, 
          orderDate: new Date().toISOString(),
          stripeSessionId: session.id,
          total: session.amount_total ? session.amount_total / 100 : 0,
          status: 'paid',
          customerEmail: customerEmail,
          items: enrichedItems,
        }
      });

      console.log(`✅ Order created: ${newOrder.id}`);

      // 6. Deduct Stock
      for (const item of enrichedItems) {
        // Logic to update stock goes here
      }

    } catch (err: any) {
      console.error('❌ CRITICAL ORDER FAILURE:', err);
      return NextResponse.json({ error: 'Order fulfillment failed' }, { status: 500 });
    }
  }

  return NextResponse.json({ received: true }, { status: 200 });
}