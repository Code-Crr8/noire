import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import crypto from 'crypto'

interface SectionProps {
  padding?: { top?: "small" | "none" | "medium" | "large" | null; bottom?: "small" | "none" | "medium" | "large" | null } | null;
  gridColumns?: number | null;
  gap?: string | null;
  backgroundColor?: string | null;
}

interface CtaLink {
  type: 'custom' | 'reference';
  url?: string;
  reference?: {
    relationTo: string;
    value: {
      slug: string;
    };
  };
  label: string;
  style?: "filled" | "elevated" | "filled-tonal" | "outlined" | "text" | "destructive" | "tertiary" | "link";
  size?: "Extra small" | "Small" | "Medium" | "Large" | "Extra large";
  cornerStyle?: "round" | "square" | "custom";
  buttonType?: "default" | "toggle";
}

interface HeroProps {
  headline?: string | null;
  subheadline?: string | null;
  alignment?: string | null;
  cta?: CtaLink[] | null;
}

/**
 * Maps the button style from Payload's select field to the variant name used in the frontend button component.
 * @param style The style string from the database (e.g., "Filled button").
 * @returns The corresponding frontend variant name (e.g., "filled").
 */
function mapButtonStyleToVariant(style: string | undefined | null): CtaLink['style'] {
  const mapping: { [key: string]: CtaLink['style'] } = {
    'Elevated button': 'elevated',
    'Filled button': 'filled',
    'Filled tonal button': 'filled-tonal',
    'Outlined button': 'outlined',
    'Text button': 'text',
  };
  return style ? mapping[style] : undefined;
}

function mapButtonSize(size: string | undefined | null): CtaLink['size'] {
  const mapping: { [key: string]: CtaLink['size'] } = {
    'Extra small': 'Extra small',
    'Small': 'Small',
    'Medium': 'Medium',
    'Large': 'Large',
    'Extra large': 'Extra large',
  };
  return size ? mapping[size] : undefined;
}

function mapCornerStyle(cornerStyle: string | undefined | null): CtaLink['cornerStyle'] {
  // Define the list of valid, expected values.
  const validStyles: Array<CtaLink['cornerStyle']> = ['round', 'square', 'custom'];

  // Check if the incoming cornerStyle is in our list of valid styles.
  if (cornerStyle && validStyles.includes(cornerStyle as CtaLink['cornerStyle'])) {
    // If it is, return it directly.
    return cornerStyle as CtaLink['cornerStyle'];
  }

  // Otherwise, return a safe default value.
  return 'custom';
}

function mapButtonType(type: string | undefined | null): CtaLink['buttonType'] {
  const mapping: { [key: string]: CtaLink['buttonType'] } = {
    'default': 'default',
    'toggle': 'toggle',
  };
  return type ? mapping[type] : 'default';
}

function getImageUrl(image: any, sizeName: string, supportsAvif: boolean): string | null {
  if (typeof image !== 'object' || image === null) {
    return null;
  }

  const avifSize = `${sizeName}_avif`;
  const webpSize = `${sizeName}_webp`;

  // Prioritize AVIF if supported, then fall back to WebP, then the base size, and finally the original URL.
  if (supportsAvif && image.sizes?.[avifSize]?.url) {
    return image.sizes[avifSize].url;
  }

  if (image.sizes?.[webpSize]?.url) {
    return image.sizes[webpSize].url;
  }
  
  return image.url || null;
}

// Helper function to detect if the request is from a mobile device
function isMobileDevice(userAgent: string | null): boolean {
  console.log('User-Agent in isMobileDevice:', userAgent);
  if (!userAgent) return false;

  // Check for common mobile keywords and exclude known desktop browser/OS identifiers
  const isMobile = /(android|iphone|ipad|ipod|windows phone|iemobile|mobile|mobi)/i.test(userAgent) &&
                   !/(tablet|kindle|playbook|silk)|(windows nt|macintosh|x11|linux|cros)/i.test(userAgent);

  console.log('isMobile in isMobileDevice:', isMobile);
  return isMobile;
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const host = req.headers.get('host')
  const apiKey = req.headers.get('NEXT_PUBLIC_API_KEY')
  const userAgent = req.headers.get('user-agent')
  const isMobile = isMobileDevice(userAgent)
  const acceptHeader = req.headers.get('accept');
  const supportsAvif = !!acceptHeader?.includes('image/avif');

  const payload = await getPayload({ config: configPromise })
  
  try {
    if (!apiKey) {
      return NextResponse.json({ error: 'API key is missing' }, { status: 401 });
    }

    // 1. Find the page by slug and domain
    const pages = await payload.find({
      collection: 'pages',
      where: {
        slug: {
          equals: slug,
        },
        'company.apiKey': {
          equals: apiKey,
        },
        _status: {
          equals: 'published',
        },
      },
      limit: 1,
      depth: 4,
    })

    if (pages.docs.length === 0) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 })
    }

    const page = pages.docs[0]
    const company = (typeof page.company === 'object' && page.company) ? page.company : null;

    if (!company) {
      return NextResponse.json({ error: 'Company data is missing or invalid for this page.' }, { status: 404 });
    }

    // 2. Fetch header separately based on company
    const headers = await payload.find({
      collection: 'headers',
      where: {
        company: {
          equals: company.id,
        },
      },
      limit: 1,
      depth: 3,
    })

    const header = headers.docs.length > 0 ? headers.docs[0] : null;
    console.log('Found header:', JSON.stringify(header, null, 2));

    // 3. Process navigation
    const navigation = header?.navItems?.map((item: any) => {
      console.log('Processing nav item:', JSON.stringify(item, null, 2));
      
      if (item.blockType === 'link') {
        let href = null;
        let label = null;

        if (item.link) {
          label = item.link.label;
          
          if (item.link.type === 'custom' && item.link.url) {
            href = item.link.url;
          } else if (item.link.type === 'reference' && item.link.reference) {
            // You'll need to populate this separately or handle the ID
            if (typeof item.link.reference === 'object' && item.link.reference !== null) {
              href = `/${item.link.reference.slug}`;
            } else {
              // If it's just an ID, you might need to fetch it
              console.log('Reference is just an ID:', item.link.reference);
            }
          }
        }

        if (label) {
          return {
            label: label,
            href: href,
            type: 'link'
          };
        }
      } else if (item.blockType === 'cartIcon') {
        return {
          label: 'Cart',
          href: item.href,
          type: 'cart'
        };
      } else if (item.blockType === 'loginButton') {
        return {
          label: item.label || 'Login',
          href: '/login',
          type: 'login'
        };
      }
      
      return null;
    }).filter(Boolean) || [];

    console.log('Final navigation:', JSON.stringify(navigation, null, 2));

    // 4. Construct the response
    // Prioritize the header-specific logo if it's a populated object, otherwise fall back to the company logo.
    const logoObject = (header && typeof header.logo === 'object' && header.logo !== null)
      ? header.logo
      : (typeof company.logo === 'object' && company.logo !== null) ? company.logo : null;

    const logoUrl = getImageUrl(logoObject, 'thumbnail', supportsAvif);
    const ogImageUrl = getImageUrl(page.meta?.image, 'og', supportsAvif) || "/images/social-og-card.webp";
    const logoThumbhash = logoObject?.thumbhash || null;

     const response: any = {
      page: {
        slug: page.slug,
        meta: {
          title: page.meta?.title || "Cuisine Clément | Passie voor het pure",
          description: page.meta?.description || "Ontdek onze selectie van ambachtelijke kazen, warme gerechten en heerlijke desserts, met passie bereid door Cuisine Clément.",
          ogImage: {
            alt: (typeof page.meta?.image === 'object' && page.meta.image !== null && 'alt' in page.meta.image) ? page.meta.image.alt : "An assortment of delicious dishes from Cuisine Clément.",
            url: ogImageUrl,
          }
        }
      },
      site: {
        name: company.name,
        logo: logoUrl ? { url: logoUrl, thumbhash: logoThumbhash } : null,
      },
      theme: {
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
      },
      navigation: navigation,
      layout: [], // Will be populated next
      lazyLoadSectionsUrl: '', // Will be populated next
    }

    // 5. Process layout based on device type
    const transformBlock = (block: any) => {
      switch (block.blockType) {
        case 'hero':
          return {
            component: 'Hero',
            props: {
              headline: block.headline,
              subheadline: block.subheadline,
              alignment: block.alignment,
              cta: block.cta && block.cta.label ? {
                type: 'custom',
                url: block.cta.href || undefined,
                label: block.cta.label,
                style: mapButtonStyleToVariant(block.cta.style),
                size: mapButtonSize(block.cta.size),
                cornerStyle: mapCornerStyle(block.cta.cornerStyle),
                buttonType: mapButtonType(block.cta.type),
              } : undefined,
            },
          };
        case 'featuredProducts':
          return {
            component: 'ProductCarousel',
            props: {
              headline: block.headline,
              products:
                (
                  block.products?.map((p: any) => {
                    if (typeof p !== 'object' || p === null) {
                      return null
                    }
                    const media = Array.isArray(p.media) ? p.media[0] : p.media
                    const mediaObject = typeof media === 'object' && media !== null ? media : null

                    return {
                      id: p.id,
                      thumbhash: mediaObject?.thumbhash || null,
                     
                    }
                  }) || []
                ).filter(Boolean) || [],
            },
          }
        case 'productCategories':
          return {
            component: 'CategoryGrid',
            props: {
              headline: block.headline,
              gridColumns: block.gridColumns,
              categoryIds: block.categories?.map((c: any) => (typeof c === 'object' ? c.id : c)) || [],
            },
          };
        case 'cta':
          return {
            component: 'CTABlock',
            props: {
              headline: block.headline,
              subheadline: block.subheadline,
              alignment: block.alignment,
              button: block.button && block.button.label ? {
                type: 'custom',
                url: block.button.href || undefined,
                label: block.button.label,
                style: mapButtonStyleToVariant(block.button.style),
                size: mapButtonSize(block.button.size),
                cornerStyle: mapCornerStyle(block.button.cornerStyle),
                buttonType: mapButtonType(block.button.type),
              } : undefined,
            },
          };
        default:
          return null;
      }
    };

    const transformSection = (section: any) => {
      if (section.blockType !== 'section' || !section.blocks) {
        return null;
      }

      const sectionProps: SectionProps = {};
      if (section.gridConfig) {
        const cols = parseInt(section.gridConfig.split('-')[0], 10);
        sectionProps.gridColumns = isNaN(cols) ? 1 : cols;
      }
      if (section.gap) sectionProps.gap = section.gap;
      if (section.backgroundColor) sectionProps.backgroundColor = section.backgroundColor;
      if (section.padding) sectionProps.padding = section.padding;

      const children = section.blocks.map(transformBlock).filter(Boolean);

      if (children.length === 0) {
        return null;
      }

      return {
        component: 'Section',
        props: sectionProps,
        children,
      };
    };

    const allSections = page.layout.map(transformSection).filter(Boolean);

    if (isMobile) {
      // For mobile, send only the first section initially
      if (allSections.length > 0) {
        response.layout = [allSections[0]];
      }
      response.lazyLoadSectionsUrl = `/api/page/${slug}/remaining-mobile-sections`;
    } else {
      // For desktop, find the first three sections (Hero, Products, Categories)
      const initialSections = [];
      const componentOrder = ['Hero', 'ProductCarousel', 'CategoryGrid'];
      let sectionsFound = 0;

      for (const section of allSections) {
        if (sectionsFound >= 3) break;

        // Check if the section contains one of the desired components
        const hasComponent = section && Array.isArray(section.children)
          ? section.children.some((child: any) => componentOrder.includes(child.component))
          : false;

        if (hasComponent) {
          initialSections.push(section);
          sectionsFound++;
        }
      }

      // A fallback in case the structure is different
      if (initialSections.length === 0 && allSections.length > 0) {
        response.layout = allSections.slice(0, 3);
      } else {
        response.layout = initialSections;
      }

      response.lazyLoadSectionsUrl = `/api/page/${slug}/footer-section`;
    }

    const body = JSON.stringify(response);
    const etag = crypto.createHash('sha1').update(body).digest('hex');

    const ifNoneMatch = req.headers.get('if-none-match');

    if (ifNoneMatch === etag) {
      return new NextResponse(null, { status: 304 });
    }

    const res = NextResponse.json(response);
    res.headers.set('ETag', etag);
    return res;

  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}