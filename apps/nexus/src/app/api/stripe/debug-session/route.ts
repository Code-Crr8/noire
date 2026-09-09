import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getPayload } from 'payload';
import configPromise from '@payload-config';

// GET /api/stripe/debug-session?session_id=cs_test_xxx
// Temporary diagnostic route: fetches a Checkout Session + its PaymentIntent
// directly from Stripe and logs everything, so we can see the real data
// without needing webhook delivery to work locally.
export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get('session_id');
  const companyId = Number(req.nextUrl.searchParams.get('company_id'));

  if (!sessionId) {
    return NextResponse.json({ error: 'Missing session_id query param' }, { status: 400 });
  }
  if (!Number.isInteger(companyId) || companyId <= 0) {
    return NextResponse.json({ error: 'Missing company_id query param' }, { status: 400 });
  }

  const payload = await getPayload({ config: configPromise });
  const company = await payload.findByID({ collection: 'companies', id: companyId });
  if (!company.stripeSecretKey) {
    return NextResponse.json({ error: 'Stripe secret key is not configured for this company.' }, { status: 500 });
  }
  const stripe = new Stripe(company.stripeSecretKey);

  console.log('====================================================');
  console.log(`🐛 [debug-session] Fetching session ${sessionId}`);

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ['payment_intent'],
    });

    console.log('🐛 session.id:', session.id);
    console.log('🐛 session.metadata:', session.metadata);
    console.log('🐛 session.customer_details:', session.customer_details);
    console.log('🐛 session.payment_intent:', session.payment_intent);
    console.log('🐛 session.shipping_details (if any):', (session as any).shipping_details);
    console.log('🐛 session.shipping_cost (if any):', (session as any).shipping_cost);

    let paymentIntent: Stripe.PaymentIntent | null = null;
    if (session.payment_intent && typeof session.payment_intent !== 'string') {
      paymentIntent = session.payment_intent as Stripe.PaymentIntent;
    } else if (typeof session.payment_intent === 'string') {
      paymentIntent = await stripe.paymentIntents.retrieve(session.payment_intent);
    }

    if (paymentIntent) {
      console.log('🐛 paymentIntent.id:', paymentIntent.id);
      console.log('🐛 paymentIntent.metadata:', paymentIntent.metadata);
    } else {
      console.log('🐛 No paymentIntent resolved');
    }

    // Try parsing shipping metadata exactly like the webhook does, to see
    // where it succeeds or fails.
    let shippingMethodParsed = null;
    let shippingMethodParseError = null;
    if (session.metadata?.shipping_method) {
      try {
        shippingMethodParsed = JSON.parse(session.metadata.shipping_method);
      } catch (err: any) {
        shippingMethodParseError = err.message;
      }
    }

    let shippingAddressParsed = null;
    let shippingAddressParseError = null;
    if (session.metadata?.shipping_address) {
      try {
        shippingAddressParsed = JSON.parse(session.metadata.shipping_address);
      } catch (err: any) {
        shippingAddressParseError = err.message;
      }
    }

    console.log('🐛 shippingMethodParsed:', shippingMethodParsed, 'error:', shippingMethodParseError);
    console.log('🐛 shippingAddressParsed:', shippingAddressParsed, 'error:', shippingAddressParseError);
    console.log('====================================================');

    return NextResponse.json({
      sessionId: session.id,
      sessionMetadata: session.metadata,
      customerDetails: session.customer_details,
      paymentIntentId: paymentIntent?.id ?? null,
      paymentIntentMetadata: paymentIntent?.metadata ?? null,
      shippingDetails: (session as any).shipping_details ?? null,
      shippingCost: (session as any).shipping_cost ?? null,
      shippingMethodParsed,
      shippingMethodParseError,
      shippingAddressParsed,
      shippingAddressParseError,
    });
  } catch (err: any) {
    console.error('🐛 [debug-session] Error:', err.message);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}