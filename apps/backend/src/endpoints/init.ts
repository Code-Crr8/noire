import type { Endpoint } from 'payload';

export const initEndpoint: Endpoint = {
  path: '/init',
  method: 'post',
  handler: async (req) => {
    const apiKey = req.headers.get('x-api-key');
    const domain = req.query.domain; // Assuming domain is passed as a query parameter

    if (!apiKey || !domain) {
      return Response.json({ message: 'API Key and Domain parameters are required.' }, { status: 400 });
    }

    const companies = await req.payload.find({
      collection: 'companies',
      where: {
        domain: {
          equals: domain,
        },
        apiKey: {
          equals: apiKey,
        },
      },
      limit: 1, // We expect only one company per domain and API key
    });

    if (companies.docs.length === 0) {
      return Response.json({ message: 'Unauthorized or Company not found.' }, { status: 401 });
    }

    const company = companies.docs[0];

    const colorsAndFonts = {
      id: company.id,
      name: company.name,
      font: company.font,
      colors: {
        primaryColor: company.primaryColor,
        onPrimaryColor: company.onPrimaryColor,
        secondaryColor: company.secondaryColor,
        onSecondaryColor: company.onSecondaryColor,
        accentColor: company.accentColor,
        onAccentColor: company.onAccentColor,
        tertiaryColor: company.tertiaryColor,
        onTertiaryColor: company.onTertiaryColor,
        backgroundColor: company.backgroundColor,
        textColor: company.textColor,
      },
    };

    return Response.json(colorsAndFonts);
  },
};

export const pageSlugEndpoint: Endpoint = {
  path: '/pages/:slug',
  method: 'get',
  handler: async (req) => {
    const slug = (req as any).params.slug;
    const host = req.headers.get('host');

    if (!slug) {
      return Response.json({ message: 'Slug parameter is required.' }, { status: 400 });
    }

    const payload = req.payload;

    let companyId: string | number | null = null;

    if (host) {
      const companies = await payload.find({
        collection: 'companies',
        where: {
          domain: {
            equals: host,
          },
        },
        limit: 1,
        pagination: false,
      });
      
      if (companies.docs.length > 0) {
        companyId = companies.docs[0].id;
      }
    }

    if (!companyId) {
      return Response.json({ message: 'Company not found for this domain.' }, { status: 404 });
    }

    const pages = await payload.find({
      collection: 'pages',
      where: {
        and: [
          {
            slug: {
              equals: slug,
            },
          },
          {
            company: {
              equals: companyId,
            },
          },
        ]
      },
      limit: 1,
    });

    if (pages.docs.length === 0) {
      return Response.json({ message: 'Page not found.' }, { status: 404 });
    }

    const page = pages.docs[0];

    return Response.json(page);
  },
};