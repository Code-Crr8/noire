import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import configPromise from '@payload-config';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  const apiKey = req.headers.get('API_KEY');

  const payload = await getPayload({ config: configPromise });

  try {
    if (!apiKey) {
      return NextResponse.json({ error: 'API key is missing' }, { status: 401 });
    }

    const companies = await payload.find({
      collection: 'companies',
      where: {
        apiKey: { equals: apiKey },
      },
      limit: 1,
      depth: 1,
    });

    if (companies.docs.length === 0) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 });
    }

    const company = companies.docs[0];
    
    // Safety checks
    const light = company.theme?.lightScheme || {};
    const dark = company.theme?.darkScheme || {};

    // 👇 THE FIX:
    // Instead of typing "primary: ...", "secondary: ...", we just pass the objects.
    // This automatically includes 'surfaceContainerLow', 'outlineVariant', and any future colors.
    
    const theme = {
      // 1. Send the raw Light Scheme (Includes all surface containers)
      lightScheme: light,

      // 2. Send the Dark Scheme
      // We merge light into dark ({...light, ...dark}) to ensure that if a dark key 
      // is missing in the DB, it falls back to the light color instead of crashing.
      darkScheme: { ...light, ...dark },

      typography: {
        fontFamily: company.theme?.font || "Inter, sans-serif",
      },

      // Measurement IDs are public and scoped to the company selected by API_KEY.
      measurementId: company.nextPublicGaId || null,
    };

    const body = JSON.stringify(theme);
    const etag = crypto.createHash('sha1').update(body).digest('hex');

    if (req.headers.get('if-none-match') === etag) {
      return new NextResponse(null, { status: 304 });
    }

    const res = NextResponse.json(theme);
    res.headers.set('ETag', etag);
    return res;

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 });
  }
}