import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getPayload } from 'payload';
import configPromise from '@payload-config';

const getCheckoutSessionFromEvent = async (stripe: Stripe, event: Stripe.Event): Promise<Stripe.Checkout.Session | null> => {
  if (event.type === 'checkout.session.completed' || event.type === 'checkout.session.async_payment_succeeded') {
    return event.data.object as Stripe.Checkout.Session;
  }

  let paymentIntentId: string | null = null;

  if (event.type === 'payment_intent.succeeded') {
    const paymentIntent = event.data.object as Stripe.PaymentIntent;
    paymentIntentId = paymentIntent.id;
  } else if (event.type === 'charge.succeeded') {
    const charge = event.data.object as Stripe.Charge;
    paymentIntentId = typeof charge.payment_intent === 'string'
      ? charge.payment_intent
      : charge.payment_intent?.id || null;
  }

  if (!paymentIntentId) {
    return null;
  }

 const sessions = await stripe.checkout.sessions.list({
  payment_intent: paymentIntentId,
  limit: 1,
});
const sessionId = sessions.data[0]?.id;
if (!sessionId) return null;
return await stripe.checkout.sessions.retrieve(sessionId);

  return sessions.data[0] ?? null;
};

export async function POST(req: NextRequest) {
  const payload = await getPayload({ config: configPromise });
  let event: Stripe.Event;
  let stripe: Stripe;

  try {
    const buf = await req.text();
    const sig = req.headers.get('stripe-signature') as string;
    const rawEvent = JSON.parse(buf) as { data?: { object?: { metadata?: { company_id?: string } } } };
    const companyId = Number(rawEvent.data?.object?.metadata?.company_id);
    if (!Number.isInteger(companyId) || companyId <= 0) {
      return NextResponse.json({ error: 'Webhook event is missing a valid company_id.' }, { status: 400 });
    }
    const company = await payload.findByID({ collection: 'companies', id: companyId });
    if (!company.stripeSecretKey || !company.stripeWebhookSecret) {
      return NextResponse.json({ error: 'Stripe credentials are not configured for this company.' }, { status: 500 });
    }
    stripe = new Stripe(company.stripeSecretKey);

    // Validate that the request actually came from Stripe
    event = stripe.webhooks.constructEvent(buf, sig, company.stripeWebhookSecret);
  } catch (err: any) {
    console.error(`❌ Webhook Signature Error: ${err.message}`);
    return NextResponse.json({ error: `Webhook Error: ${err.message}` }, { status: 400 });
  }

  console.log('Stripe webhook event received:', event.type);

  let session = await getCheckoutSessionFromEvent(stripe, event);
  if (!session) {
    console.log(`⚠️ Unsupported Stripe event or no Checkout Session found for event ${event.type}`);
    return NextResponse.json({ received: true }, { status: 200 });
  }

  // Retrieve the full session directly from Stripe API to ensure metadata and payment_intent are fully loaded
  session = await stripe.checkout.sessions.retrieve(session.id, {
    expand: ['payment_intent'],
  });

  const stripeSession = session as any;
  const customerEmail = session.customer_details?.email;
  const paymentIntentId = typeof session.payment_intent === 'string'
    ? session.payment_intent
    : session.payment_intent?.id || null;

  console.log(`💰 Payment resolved for session ${session.id}`, {
    eventType: event.type,
    paymentIntentId,
    customerEmail,
  });

  try {
    const existingOrder = await payload.find({
      collection: 'orders',
      where: {
        or: [
          { paymentIntentID: { equals: paymentIntentId } },
          { stripeSessionId: { equals: session.id } },
        ],
      },
      limit: 1,
      overrideAccess: true,
    });

    if (existingOrder.docs.length > 0) {
      console.log(`🔁 Order already exists for session ${session.id} or payment intent ${paymentIntentId}`);
      return NextResponse.json({ received: true }, { status: 200 });
    }

    const cartItemsMeta = session.metadata?.cart_content
      ? JSON.parse(session.metadata.cart_content)
      : [];

      const hasValues = (obj: any) => {
        if (!obj || typeof obj !== 'object') return false;
        return Object.values(obj).some((value) => value !== null && value !== undefined && value !== '');
      };

      let shippingMethodMeta: any = null;
      if (session.metadata?.shipping_method) {
        try {
          const parsed = JSON.parse(session.metadata.shipping_method);
          if (parsed && typeof parsed === 'object' && hasValues(parsed)) {
            shippingMethodMeta = {
              methodId: parsed.methodId || parsed.id || null,
              name: parsed.name || parsed.serviceLevel || null,
              carrier: parsed.carrier || null,
              serviceLevel: parsed.serviceLevel || null,
              price: Number(parsed.price ?? 0),
            };
            if (!hasValues(shippingMethodMeta)) {
              shippingMethodMeta = null;
            }
          }
        } catch (err) {
          console.warn('Invalid shipping_method metadata', err);
        }
      }

      let shippingAddressMeta: any = null;
      if (session.metadata?.shipping_address) {
        try {
          const parsed = JSON.parse(session.metadata.shipping_address);
          if (parsed && typeof parsed === 'object' && hasValues(parsed)) {
            shippingAddressMeta = parsed;
          }
        } catch (err) {
          console.warn('Invalid shipping_address metadata', err);
        }
      }

      if (!shippingAddressMeta && stripeSession.shipping_details) {
        const fallbackAddress = {
          street: stripeSession.shipping_details.address?.line1 || null,
          city: stripeSession.shipping_details.address?.city || null,
          state: stripeSession.shipping_details.address?.state || null,
          postalCode: stripeSession.shipping_details.address?.postal_code || null,
          country: stripeSession.shipping_details.address?.country || null,
        };
        if (hasValues(fallbackAddress)) {
          shippingAddressMeta = fallbackAddress;
        }
      }

      if (!shippingMethodMeta && stripeSession.shipping_option) {
        shippingMethodMeta = {
          methodId: stripeSession.shipping_option,
          name: String(stripeSession.shipping_option),
          carrier: null,
          serviceLevel: null,
          price: 0,
        };
      }

      // If we still don't have shipping metadata, try the PaymentIntent metadata
      // (async payment flows often attach metadata to the PaymentIntent instead)
      if ((!shippingMethodMeta || !shippingAddressMeta) && paymentIntentId) {
        try {
          let paymentIntent: Stripe.PaymentIntent | null = null;

          // If the webhook event itself contains a PaymentIntent with metadata, use that first
          if (event.type && event.type.startsWith('payment_intent') && (event.data.object as any)?.metadata) {
            paymentIntent = event.data.object as Stripe.PaymentIntent;
          } else {
            paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId as string);
          }

          const piMeta = (paymentIntent && (paymentIntent as any).metadata) || {};

          if (!shippingMethodMeta && piMeta.shipping_method) {
            try {
              const parsed = JSON.parse(piMeta.shipping_method);
              if (parsed && typeof parsed === 'object' && hasValues(parsed)) {
                shippingMethodMeta = {
                  methodId: parsed.methodId || parsed.id || null,
                  name: parsed.name || parsed.serviceLevel || null,
                  carrier: parsed.carrier || null,
                  serviceLevel: parsed.serviceLevel || null,
                  price: Number(parsed.price ?? 0),
                };
                if (!hasValues(shippingMethodMeta)) shippingMethodMeta = null;
              }
            } catch (err) {
              console.warn('Invalid shipping_method in PaymentIntent metadata', err);
            }
          }

          if (!shippingAddressMeta && piMeta.shipping_address) {
            try {
              const parsed = JSON.parse(piMeta.shipping_address);
              if (parsed && typeof parsed === 'object' && hasValues(parsed)) {
                shippingAddressMeta = parsed;
              }
            } catch (err) {
              console.warn('Invalid shipping_address in PaymentIntent metadata', err);
            }
          }
        } catch (err) {
          console.warn('Failed to retrieve PaymentIntent for metadata fallback', err);
        }
      }

      console.log('Stripe webhook parsing:', {
        metadata: session.metadata,
        shippingMethodMeta,
        shippingAddressMeta,
        stripeShippingDetails: stripeSession.shipping_details,
        stripeShippingOption: stripeSession.shipping_option,
      });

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
          paymentIntentID: paymentIntentId,
          total: session.amount_total ? session.amount_total / 100 : 0,
          status: 'paid',
          customerEmail: customerEmail,
          shippingAddress: shippingAddressMeta,
          shippingMethod: shippingMethodMeta,
          items: enrichedItems,
        } as any,
        overrideAccess: true,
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

  return NextResponse.json({ received: true }, { status: 200 });
}