import { NextRequest, NextResponse } from 'next/server';
import Stripe from 'stripe';
import { getPayload } from 'payload';
import configPromise from '@payload-config';

// Utility to clean up rich text
const getPlainTextFromRichText = (richText: any): string => {
  if (!richText || !richText.root || !Array.isArray(richText.root.children)) {
    return '';
  }
  let plainText = '';
  richText.root.children.forEach((node: any) => {
    if (node.children && Array.isArray(node.children)) {
      node.children.forEach((child: any) => {
        if (child.text) plainText += child.text;
      });
    }
  });
  return plainText.trim();
};

export async function POST(req: NextRequest) {
  try {
    const { items, customerEmail, shippingMethod, shippingAddress } = await req.json();

    if (!items || !Array.isArray(items) || items.length === 0) {
      return new NextResponse(JSON.stringify({ error: 'Line items are required.' }), {
        status: 400,
        headers: { 'Access-Control-Allow-Origin': req.headers.get('origin') || '*' }
      });
    }

    const payload = await getPayload({ config: configPromise });
    const stripeLineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = [];
    let companyId: number | null = null;
    
    // --- 1. SERVER URL (For Images) ---
    // This stays constant. It is the URL of THIS backend (where images live).
    const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';

    for (const item of items) {
      const productId = item.id || item.productId;
      const quantity = item.quantity;
      const variantId = item.variantId;

      if (!productId || !quantity || quantity <= 0) {
        return new NextResponse(JSON.stringify({ error: 'Invalid item data provided.' }), {
            status: 400,
            headers: { 'Access-Control-Allow-Origin': req.headers.get('origin') || '*' }
        });
      }

      const productDoc = await payload.findByID({
        collection: 'products',
        id: productId,
      });

      if (!productDoc || productDoc.status !== 'published') {
        return new NextResponse(JSON.stringify({ error: `Product ${productId} not found/published.` }), {
            status: 404,
            headers: { 'Access-Control-Allow-Origin': req.headers.get('origin') || '*' }
        });
      }

      const productCompanyId = typeof productDoc.company === 'object'
        ? productDoc.company?.id
        : productDoc.company;
      if (typeof productCompanyId !== 'number') {
        return NextResponse.json({ error: `Product ${productId} has no company.` }, { status: 400 });
      }
      if (companyId !== null && companyId !== productCompanyId) {
        return NextResponse.json({ error: 'All checkout products must belong to the same company.' }, { status: 400 });
      }
      companyId = productCompanyId;

      let unitAmount: number | undefined;
      let productName: string = productDoc.name;
      
      const productTypeBlock = Array.isArray(productDoc.productType) ? productDoc.productType[0] : undefined;

      if (!productTypeBlock) {
        return new NextResponse(JSON.stringify({ error: `Product ${productId} config error.` }), {
            status: 400,
            headers: { 'Access-Control-Allow-Origin': req.headers.get('origin') || '*' }
        });
      }

      switch (productTypeBlock.blockType) {
        case 'simple':
          unitAmount = Math.round((productTypeBlock.price || 0) * 100);
          break;
        case 'weighted':
          unitAmount = Math.round((productTypeBlock.pricePerUnit || 0) * 100);
          break;
        case 'variable':
          if (!variantId || !productTypeBlock.variants) {
             return new NextResponse(JSON.stringify({ error: `Variant ID required for variable product.` }), {
                status: 400,
                headers: { 'Access-Control-Allow-Origin': req.headers.get('origin') || '*' }
            });
          }
          const variant = productTypeBlock.variants.find((v: any) => v.id === variantId);
          if (!variant) {
            return new NextResponse(JSON.stringify({ error: `Variant not found.` }), {
                status: 404,
                headers: { 'Access-Control-Allow-Origin': req.headers.get('origin') || '*' }
            });
          }
          unitAmount = Math.round((variant.price || 0) * 100);
          productName = `${productDoc.name} - ${variant.name}`;
          break;
        default:
          return new NextResponse(JSON.stringify({ error: `Unknown product type.` }), {
            status: 400,
            headers: { 'Access-Control-Allow-Origin': req.headers.get('origin') || '*' }
        });
      }

      if (unitAmount === undefined || unitAmount <= 0) {
        return new NextResponse(JSON.stringify({ error: `Invalid price for product ${productName}.` }), {
            status: 400,
            headers: { 'Access-Control-Allow-Origin': req.headers.get('origin') || '*' }
        });
      }

      let imageUrl = '';
      if (productDoc.media && Array.isArray(productDoc.media) && productDoc.media.length > 0) {
        const mediaItem = productDoc.media[0] as any;
        if (mediaItem.url) {
            imageUrl = mediaItem.url.startsWith('http') 
                ? mediaItem.url 
                : `${serverUrl}${mediaItem.url}`;
        }
      }

      const plainTextDescription = getPlainTextFromRichText(productDoc.description);
      const shortDescription = plainTextDescription.substring(0, 500);

      stripeLineItems.push({
        price_data: {
          currency: 'eur',
          product_data: {
            name: productName,
            description: shortDescription || undefined,
            images: imageUrl ? [imageUrl] : [],
          },
          unit_amount: unitAmount,
        },
        quantity: quantity,
      });
    }

    if (shippingMethod && shippingMethod.price > 0) {
      stripeLineItems.push({
        price_data: {
          currency: 'eur',
          product_data: {
            name: shippingMethod.name,
            description: shippingMethod.carrier || 'Verzending',
          },
          unit_amount: Math.round(Number(shippingMethod.price) * 100),
        },
        quantity: 1,
      });
    }

    // --- 2. DYNAMIC FRONTEND ORIGIN ---
    // The 'origin' header tells us exactly who is calling (localhost:3001, frontend-A.com, etc.)
    // We default to localhost:3000 ONLY if the header is missing (e.g. server-side calls or Postman)
    const requestOrigin = req.headers.get('origin');
    const frontendUrl = requestOrigin || 'http://localhost:3000';

    const shippingMethodData = shippingMethod
      ? {
          methodId: shippingMethod.id,
          name: shippingMethod.name,
          carrier: shippingMethod.carrier || null,
          serviceLevel: shippingMethod.serviceLevel || null,
          price: Number(shippingMethod.price ?? 0),
        }
      : null;

    const shippingAddressData = shippingAddress
      ? {
          street: shippingAddress.street || null,
          city: shippingAddress.city || null,
          state: shippingAddress.state || null,
          postalCode: shippingAddress.postalCode || null,
          country: shippingAddress.country || null,
        }
      : null;

    const company = await payload.findByID({ collection: 'companies', id: companyId as number });
    if (!company.stripeSecretKey) {
      return NextResponse.json({ error: 'Stripe secret key is not configured for this company.' }, { status: 500 });
    }
    const stripe = new Stripe(company.stripeSecretKey, { apiVersion: '2025-11-17.clover' });

    console.log('Stripe checkout payload:', {
      shippingMethodData,
      shippingAddressData,
      customerEmail,
      items,
      stripeLineItems,
    });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card', 'ideal', 'bancontact'],
      line_items: stripeLineItems,
      mode: 'payment',
      
      // Use the dynamic origin to redirect back to the correct frontend
      success_url: `${frontendUrl}/?payment_success=true&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${frontendUrl}/?payment_canceled=true`, 
      
      customer_email: customerEmail,
      metadata: {
        cart_content: JSON.stringify(items),
        shipping_method: JSON.stringify(shippingMethodData),
        shipping_address: JSON.stringify(shippingAddressData),
        company_id: String(company.id),
      },
      payment_intent_data: {
        metadata: {
          cart_content: JSON.stringify(items),
          shipping_method: JSON.stringify(shippingMethodData),
          shipping_address: JSON.stringify(shippingAddressData),
          company_id: String(company.id),
        },
      },
    });

    const response = NextResponse.json({ 
        sessionId: session.id, 
        url: session.url 
    });

    // CORS: Allow the specific origin that called us
    response.headers.set('Access-Control-Allow-Origin', frontendUrl);
    
    return response;

  } catch (error: any) {
    console.error('Stripe Checkout Error:', error);
    return new NextResponse(JSON.stringify({ error: error.message || 'Server Error' }), {
        status: 500,
        headers: { 'Access-Control-Allow-Origin': req.headers.get('origin') || '*' }
    });
  }
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': req.headers.get('origin') || '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}