import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import configPromise from '@payload-config';

// Helper to pause execution
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get('session_id');

  const headers = {
    'Access-Control-Allow-Origin': req.headers.get('origin') || '*',
    'Content-Type': 'application/json',
  };

  if (!sessionId) {
    return NextResponse.json({ error: 'Session ID required' }, { status: 400, headers });
  }

  const payload = await getPayload({ config: configPromise });
  
  // Settings for retry logic
  const maxRetries = 5;
  const retryDelay = 1000; // 1 second

  try {
    // Loop to retry finding the order
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      
      const orders = await payload.find({
        collection: 'orders',
        where: {
          stripeSessionId: { equals: sessionId }
        },
        limit: 1,
        depth: 2, 
        overrideAccess: true,
      });

      // If order found, return immediately
      if (orders.docs.length > 0) {
        return NextResponse.json(orders.docs[0], { status: 200, headers });
      }

      console.log(`Attempt ${attempt}: Order not found yet for session ${sessionId}. Waiting...`);
      
      // If not found, wait before next attempt (unless it's the last attempt)
      if (attempt < maxRetries) {
        await delay(retryDelay);
      }
    }

    // If loop finishes without finding order:
    console.error(`Failed to find order after ${maxRetries} attempts.`);
    return NextResponse.json({ error: 'Order not found (processing delay)' }, { status: 404, headers });

  } catch (error) {
    console.error('Guest Order Fetch Error:', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500, headers });
  }
}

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