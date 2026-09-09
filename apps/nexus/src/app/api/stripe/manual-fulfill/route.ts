import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getPayload } from 'payload';
import configPromise from '@payload-config';

// POST /api/stripe/manual-fulfill  { "session_id": "cs_test_xxx" }
//
// DEV-ONLY convenience route. Mirrors the /api/stripe/webhook order-creation
// logic exactly, but is triggered directly with a session_id instead of
// requiring Stripe to deliver a webhook event. Use this locally until the
// Stripe CLI (`stripe listen --forward-to ...`) is set up; keep using the
// real webhook in staging/production.
export async function POST(req: NextRequest) {
  const payload = await getPayload({ config: configPromise });

  const body = await req.json().catch(() => ({}));
  const sessionId = body.session_id;
  const companyId = Number(body.company_id);

  if (!sessionId) {
    return NextResponse.json({ error: 'Missing session_id in body' }, { status: 400 });
  }
  if (!Number.isInteger(companyId) || companyId <= 0) {
    return NextResponse.json({ error: 'Missing company_id in body' }, { status: 400 });
  }

  const company = await payload.findByID({ collection: 'companies', id: companyId });
  if (!company.stripeSecretKey) {
    return NextResponse.json({ error: 'Stripe secret key is not configured for this company.' }, { status: 500 });
  }
  const stripe = new Stripe(company.stripeSecretKey);

  console.log('====================================================');
  console.log(`🛠️ [manual-fulfill] Fulfilling session ${sessionId}`);

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent'],
    });

    const customerEmail = session.customer_details?.email;
    const paymentIntentId = typeof session.payment_intent === 'string'
      ? session.payment_intent
      : session.payment_intent?.id || null;

    console.log(`🛠️ session=${session.id} paymentIntentId=${paymentIntentId} customerEmail=${customerEmail}`);
    console.log('🛠️ session.metadata:', session.metadata);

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
      console.log(`🔁 Order already exists for session ${session.id}`);
      return NextResponse.json({ received: true, alreadyExists: true, orderId: existingOrder.docs[0].id }, { status: 200 });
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
          if (!hasValues(shippingMethodMeta)) shippingMethodMeta = null;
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

    console.log('🛠️ shippingMethodMeta:', shippingMethodMeta);
    console.log('🛠️ shippingAddressMeta:', shippingAddressMeta);

    if (!cartItemsMeta || cartItemsMeta.length === 0) {
      throw new Error('No cart items found in metadata.');
    }

    const productIds = cartItemsMeta.map((item: any) => item.id || item.productId);

    const dbProducts = await payload.find({
      collection: 'products',
      where: { id: { in: productIds } },
      limit: 100,
      depth: 1,
    });

    const enrichedItems = [];
    let companyId: number | null = null;

    for (const itemMeta of cartItemsMeta) {
      const dbProduct = dbProducts.docs.find((p: any) => p.id == (itemMeta.id || itemMeta.productId));
      if (!dbProduct) {
        console.warn(`Product ID ${itemMeta.id} not found in DB, skipping.`);
        continue;
      }

      if (!companyId && dbProduct.company) {
        companyId = typeof dbProduct.company === 'object'
          ? (dbProduct.company as any).id
          : dbProduct.company;
      }

      const quantity = itemMeta.quantity || 1;
      const blocks = dbProduct.productType as any[];

      let price = 0;
      let purchaseDetailBlock: any = null;

      const simpleBlock = blocks?.find((b: any) => b.blockType === 'simple');
      if (simpleBlock) {
        price = simpleBlock.price || 0;
        purchaseDetailBlock = {
          blockType: 'simpleItem',
          quantity: quantity,
          sku: simpleBlock.sku || '',
        };
      }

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

    if (enrichedItems.length === 0) throw new Error('No valid items found.');

    let userId: number | string | null = null;

    if (customerEmail) {
      const normalizedEmail = customerEmail.toLowerCase();

      const existingUsers = await payload.find({
        collection: 'users',
        where: { email: { equals: normalizedEmail } },
        limit: 1,
        overrideAccess: true,
      });

      if (existingUsers.docs.length > 0) {
        userId = existingUsers.docs[0].id;
      } else {
        try {
          const randomPassword = Math.random().toString(36).slice(-8) + 'Aa1!';
          const newUser = await payload.create({
            collection: 'users',
            data: {
              email: normalizedEmail,
              password: randomPassword,
              name: session.customer_details?.name || 'Guest',
            },
            overrideAccess: true,
          });
          userId = newUser.id;
        } catch (createError: any) {
          const retryUser = await payload.find({
            collection: 'users',
            where: { email: { equals: normalizedEmail } },
            limit: 1,
            overrideAccess: true,
          });
          if (retryUser.docs.length > 0) {
            userId = retryUser.docs[0].id;
          } else {
            throw createError;
          }
        }
      }
    }

    console.log('🛠️ Creating order with data:', {
      orderNumber: `ORD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      orderedBy: userId,
      company: companyId,
      stripeSessionId: session.id,
      paymentIntentID: paymentIntentId,
      total: session.amount_total ? session.amount_total / 100 : 0,
      status: 'paid',
      customerEmail: customerEmail,
      shippingAddress: shippingAddressMeta,
      shippingMethod: shippingMethodMeta,
      items: enrichedItems,
    });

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
    });

    console.log('🛠️ Order created in DB:', newOrder);

    return NextResponse.json({ received: true, orderId: newOrder.id, createdOrder: newOrder }, { status: 200 });
  } catch (err: any) {
    console.error('❌ [manual-fulfill] CRITICAL ORDER FAILURE:', err);
    return NextResponse.json({ error: 'Order fulfillment failed', message: err.message }, { status: 500 });
  }
}