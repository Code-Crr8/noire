import { NextRequest, NextResponse } from 'next/server';
import { getPayload } from 'payload';
import configPromise from '@payload-config';
import crypto from 'crypto';

export async function GET(req: NextRequest) {
  const apiKey = req.headers.get('NEXT_PUBLIC_API_KEY');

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

    const theme = {
      palette: {
          primary: company.theme?.lightScheme?.primary,
          onPrimary: company.theme?.lightScheme?.onPrimary,
          primaryContainer: company.theme?.lightScheme?.primaryContainer,
          onPrimaryContainer: company.theme?.lightScheme?.onPrimaryContainer,
          secondary: company.theme?.lightScheme?.secondary,
          onSecondary: company.theme?.lightScheme?.onSecondary,
          secondaryContainer: company.theme?.lightScheme?.secondaryContainer,
          onSecondaryContainer: company.theme?.lightScheme?.onSecondaryContainer,
          tertiary: company.theme?.lightScheme?.tertiary,
          onTertiary: company.theme?.lightScheme?.onTertiary,
          tertiaryContainer: company.theme?.lightScheme?.tertiaryContainer,
          onTertiaryContainer: company.theme?.lightScheme?.onTertiaryContainer,
          error: company.theme?.lightScheme?.error,
          onError: company.theme?.lightScheme?.onError,
          errorContainer: company.theme?.lightScheme?.errorContainer,
          onErrorContainer: company.theme?.lightScheme?.onErrorContainer,
          background: company.theme?.lightScheme?.background,
          onBackground: company.theme?.lightScheme?.onBackground,
          surface: company.theme?.lightScheme?.surface,
          onSurface: company.theme?.lightScheme?.onSurface,
          surfaceVariant: company.theme?.lightScheme?.surfaceVariant,
          onSurfaceVariant: company.theme?.lightScheme?.onSurfaceVariant,
          outline: company.theme?.lightScheme?.outline,
          outlineVariant: company.theme?.lightScheme?.outlineVariant,
          shadow: company.theme?.lightScheme?.shadow,
          scrim: company.theme?.lightScheme?.scrim,
          inverseSurface: company.theme?.lightScheme?.inverseSurface,
          inverseOnSurface: company.theme?.lightScheme?.inverseOnSurface,
          inversePrimary: company.theme?.lightScheme?.inversePrimary,
        },
        paletteDark: {
          primaryDark: company.theme?.darkScheme?.primary || company.theme?.lightScheme?.primary,
          onPrimaryDark: company.theme?.darkScheme?.onPrimary || company.theme?.lightScheme?.onPrimary,
          primaryContainerDark: company.theme?.darkScheme?.primaryContainer || company.theme?.lightScheme?.primaryContainer,
          onPrimaryContainerDark: company.theme?.darkScheme?.onPrimaryContainer || company.theme?.lightScheme?.onPrimaryContainer,
          secondaryDark: company.theme?.darkScheme?.secondary || company.theme?.lightScheme?.secondary,
          onSecondaryDark: company.theme?.darkScheme?.onSecondary || company.theme?.lightScheme?.onSecondary,
          secondaryContainerDark: company.theme?.darkScheme?.secondaryContainer || company.theme?.lightScheme?.secondaryContainer,
          onSecondaryContainerDark: company.theme?.darkScheme?.onSecondaryContainer || company.theme?.lightScheme?.onSecondaryContainer,
          tertiaryDark: company.theme?.darkScheme?.tertiary || company.theme?.lightScheme?.tertiary,
          onTertiaryDark: company.theme?.darkScheme?.onTertiary || company.theme?.lightScheme?.onTertiary,
          tertiaryContainerDark: company.theme?.darkScheme?.tertiaryContainer || company.theme?.lightScheme?.tertiaryContainer,
          onTertiaryContainerDark: company.theme?.darkScheme?.onTertiaryContainer || company.theme?.lightScheme?.onTertiaryContainer,
          errorDark: company.theme?.darkScheme?.error || company.theme?.lightScheme?.error,
          onErrorDark: company.theme?.darkScheme?.onError || company.theme?.lightScheme?.onError,
          errorContainerDark: company.theme?.darkScheme?.errorContainer || company.theme?.lightScheme?.errorContainer,
          onErrorContainerDark: company.theme?.darkScheme?.onErrorContainer || company.theme?.lightScheme?.onErrorContainer,
          backgroundDark: company.theme?.darkScheme?.background || company.theme?.lightScheme?.background,
          onBackgroundDark: company.theme?.darkScheme?.onBackground || company.theme?.lightScheme?.onBackground,
          surfaceDark: company.theme?.darkScheme?.surface || company.theme?.lightScheme?.surface,
          onSurfaceDark: company.theme?.darkScheme?.onSurface || company.theme?.lightScheme?.onSurface,
          surfaceVariantDark: company.theme?.darkScheme?.surfaceVariant || company.theme?.lightScheme?.surfaceVariant,
          onSurfaceVariantDark: company.theme?.darkScheme?.onSurfaceVariant || company.theme?.lightScheme?.onSurfaceVariant,
          outlineDark: company.theme?.darkScheme?.outline || company.theme?.lightScheme?.outline,
          outlineVariantDark: company.theme?.darkScheme?.outlineVariant || company.theme?.lightScheme?.outlineVariant,
          shadowDark: company.theme?.darkScheme?.shadow || company.theme?.lightScheme?.shadow,
          scrimDark: company.theme?.darkScheme?.scrim || company.theme?.lightScheme?.scrim,
          inverseSurfaceDark: company.theme?.darkScheme?.inverseSurface || company.theme?.lightScheme?.inverseSurface,
          inverseOnSurfaceDark: company.theme?.darkScheme?.inverseOnSurface || company.theme?.lightScheme?.inverseOnSurface,
          inversePrimaryDark: company.theme?.darkScheme?.inversePrimary || company.theme?.lightScheme?.inversePrimary,
        },
        typography: {
          fontFamily: company.theme?.font || "Inter, sans-serif",
        },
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
