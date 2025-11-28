import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import configPromise from '@payload-config';

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get('session_id');

  // --- CORS HEADERS ---
  const headers = {
    'Access-Control-Allow-Origin': req.headers.get('origin') || '*',
    'Content-Type': 'application/json',
  };

  if (!sessionId) {
    return NextResponse.json({ error: 'Session ID required' }, { status: 400, headers });
  }

  const payload = await getPayload({ config: configPromise });

  try {
    const orders = await payload.find({
      collection: 'orders',
      where: {
        stripeSessionId: { equals: sessionId }
      },
      limit: 1,
      depth: 2, 
      overrideAccess: true, // <--- Key for guest access
    });

    if (orders.docs.length === 0) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404, headers });
    }

    return NextResponse.json(orders.docs[0], { status: 200, headers });

  } catch (error) {
    console.error('Guest Order Fetch Error:', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500, headers });
  }
}

// Handle Preflight Request (CORS)
export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': req.headers.get('origin') || '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}