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
  style?: "primary" | "secondary" | "outline" | "tertiary"; // Add style property
}

interface HeroProps {
  headline?: string | null;
  subheadline?: string | null;
  alignment?: string | null;
  cta?: CtaLink[] | null;
}

function getImageUrl(image: any, sizeName: string, supportsAvif: boolean): string | null {
  if (typeof image !== 'object' || image === null) {
    return null;
  }

  const avifSizeName = `${sizeName}_avif`;
  const preferredFormat = supportsAvif ? avifSizeName : sizeName;
  const fallbackFormat = sizeName;

  const selectedSize = image.sizes?.[preferredFormat] || image.sizes?.[fallbackFormat];

  if (selectedSize) {
    return selectedSize.url;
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
  const userAgent = req.headers.get('user-agent')
  const isMobile = isMobileDevice(userAgent)
  const acceptHeader = req.headers.get('accept');
  const supportsAvif = !!acceptHeader?.includes('image/avif');

  console.log('User-Agent in GET:', userAgent);
  console.log('isMobile in GET:', isMobile);

  const payload = await getPayload({ config: configPromise })

  try {
    // 1. Find the company by domain
    const companies = await payload.find({
      collection: 'companies',
      where: {
        domain: {
          equals: host,
        },
      },
      limit: 1,
      depth: 1,
    })

    if (companies.docs.length === 0) {
      return NextResponse.json({ error: 'Company not found' }, { status: 404 })
    }
    const company = companies.docs[0]

    // 2. Find the page by slug and company
    const pages = await payload.find({
      collection: 'pages',
      where: {
        slug: {
          equals: slug,
        },
        company: {
          equals: company.id,
        },
        _status: {
          equals: 'published',
        },
      },
      limit: 1,
      depth: 2, // Add depth to populate relationships
    })

    if (pages.docs.length === 0) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 })
    }
    const page = pages.docs[0]

    // 3. Fetch navigation
    const header = await payload.find({
      collection: 'headers',
      where: {
        company: {
          equals: company.id,
        },
      },
    })

    // Ensure navItems is an array of objects with label and href
    const navigation = header.docs[0]?.navItems?.map(item => {
      if (item.blockType === 'link' && item.link) {
        let href = null;
        if (item.link.type === 'custom' && item.link.url) {
          href = item.link.url;
        } else if (item.link.type === 'reference' && item.link.reference) {
          // Check if reference is populated and has a value property
          if (typeof item.link.reference === 'object' && item.link.reference.value && typeof item.link.reference.value === 'object' && item.link.reference.value.slug) {
            href = `/${item.link.reference.value.slug}`;
          }
        }
        return {
          label: item.link.label,
          href: href,
        }
      }
      return null
    }).filter(Boolean) || []

    // Dynamically retrieve section and hero props
    const firstSection = page.layout[0];
    const sectionProps: SectionProps = {};
    const heroProps: HeroProps = {};

    if (firstSection && firstSection.blockType === 'section') {
      if (firstSection.gridConfig) sectionProps.gridColumns = firstSection.gridConfig === '1-col' ? 1 : (firstSection.gridConfig === '2-col' ? 2 : undefined); // Assuming 1-col maps to 1, 2-col maps to 2
      if (firstSection.gap) sectionProps.gap = firstSection.gap;
      if (firstSection.backgroundColor) sectionProps.backgroundColor = firstSection.backgroundColor;
      if (firstSection.padding) sectionProps.padding = firstSection.padding;

      const heroBlock = firstSection.blocks?.[0];
      if (heroBlock && heroBlock.blockType === 'hero') {
        heroProps.headline = heroBlock.headline;
        heroProps.subheadline = heroBlock.subheadline;
        heroProps.alignment = heroBlock.alignment;
        const cta = heroBlock.cta;
        if (cta && cta.label) {
                    heroProps.cta = [{
            type: 'custom',
            url: cta.href || undefined,
            label: cta.label,
            style: cta.style || undefined, // Add the style property
          }];
        } else {
          heroProps.cta = [];
        }
      }
    }

    let initialLayout = [];
    let lazyLoadSectionsUrl = '';

    if (isMobile) {
      initialLayout = [
        {
          component: "Section",
          props: sectionProps,
          children: [
            {
              component: "Hero",
              props: heroProps,
            }
          ]
        }
      ];
      lazyLoadSectionsUrl = `/api/page/${slug}/remaining-mobile-sections`;
    } else {
      // Desktop: Include Hero, ProductCarousel, CategoryGrid
      initialLayout.push({
          component: "Section",
          props: sectionProps,
          children: [
            {
              component: "Hero",
              props: heroProps,
            }
          ]
        });

      // Find product carousel and category grid sections and their parent section props
      let productCarouselParentSection = null;
      let productCarouselBlock = null;
      let categoryGridParentSection = null;
      let categoryGridBlock = null;

      for (const section of page.layout) {
        if (section.blockType === 'section' && section.blocks) {
          for (const block of section.blocks) {
            if (block.blockType === 'featuredProducts') {
              productCarouselParentSection = section;
              productCarouselBlock = block;
            } else if (block.blockType === 'productCategories') {
              categoryGridParentSection = section;
              categoryGridBlock = block;
            }
          }
        }
      }

      if (productCarouselBlock && productCarouselParentSection) {
        const sectionPropsForProductCarousel: SectionProps = {};
        if (productCarouselParentSection.padding) sectionPropsForProductCarousel.padding = productCarouselParentSection.padding;
        if (productCarouselParentSection.gap) sectionPropsForProductCarousel.gap = productCarouselParentSection.gap;
        if (productCarouselParentSection.gridConfig) {
          if (productCarouselParentSection.gridConfig === '1-col') {
            sectionPropsForProductCarousel.gridColumns = 1;
          } else if (productCarouselParentSection.gridConfig === '2-col') {
            sectionPropsForProductCarousel.gridColumns = 2;
          } else {
            // Attempt to parse number from "X-col" or default to undefined
            sectionPropsForProductCarousel.gridColumns = parseInt(productCarouselParentSection.gridConfig.split('-')[0]) || undefined;
          }
        }

        initialLayout.push({
          component: "Section",
          props: sectionPropsForProductCarousel,
          children: [
            {
              component: "ProductCarousel",
              props: {
                headline: productCarouselBlock.headline,
                productIds: productCarouselBlock.products?.map(p => (typeof p === 'object' ? p.id : p)) || [],
              }
            }
          ]
        });
      }

      if (categoryGridBlock && categoryGridParentSection) {
        const sectionPropsForCategoryGrid: SectionProps = {};
        if (categoryGridParentSection.padding) sectionPropsForCategoryGrid.padding = categoryGridParentSection.padding;
        if (categoryGridParentSection.gap) sectionPropsForCategoryGrid.gap = categoryGridParentSection.gap;
        if (categoryGridParentSection.gridConfig) {
          if (categoryGridParentSection.gridConfig === '1-col') {
            sectionPropsForCategoryGrid.gridColumns = 1;
          } else if (categoryGridParentSection.gridConfig === '2-col') {
            sectionPropsForCategoryGrid.gridColumns = 2;
          } else {
            // Attempt to parse number from "X-col" or default to undefined
            sectionPropsForCategoryGrid.gridColumns = parseInt(categoryGridParentSection.gridConfig.split('-')[0]) || undefined;
          }
        }

        initialLayout.push({
          component: "Section",
          props: sectionPropsForCategoryGrid,
          children: [
            {
              component: "CategoryGrid",
              props: {
                headline: categoryGridBlock.headline,
                gridColumns: categoryGridBlock.gridColumns,
                categoryIds: categoryGridBlock.categories?.map(c => (typeof c === 'object' ? c.id : c)) || [],
              }
            }
          ]
        });
      }

      lazyLoadSectionsUrl = `/api/page/${slug}/footer-section`;
    }

    // 4. Construct the response
    const logoUrl = getImageUrl(company.logo, 'thumbnail', supportsAvif);
    const ogImageUrl = getImageUrl(page.meta?.image, 'og', supportsAvif) || "/images/social-og-card.webp";
    const logoBlurhash = typeof company.logo === 'object' && company.logo !== null ? company.logo.hashblur : null;

    const response = {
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
        logo: logoUrl ? { url: logoUrl, blurhash: logoBlurhash } : null,
      },
      theme: {
        palette: {
          primary: company.primaryColor,
          onPrimary: company.onPrimaryColor,
          primaryContainer: company.primaryContainerColor,
          onPrimaryContainer: company.onPrimaryContainerColor,
          secondary: company.secondaryColor,
          onSecondary: company.onSecondaryColor,
          secondaryContainer: company.secondaryContainerColor,
          onSecondaryContainer: company.onSecondaryContainerColor,
          tertiary: company.tertiaryColor,
          onTertiary: company.onTertiaryColor,
          tertiaryContainer: company.tertiaryContainerColor,
          onTertiaryContainer: company.onTertiaryContainerColor,
          error: company.errorColor,
          onError: company.onErrorColor,
          errorContainer: company.errorContainerColor,
          onErrorContainer: company.onErrorContainerColor,
          background: company.backgroundColor,
          onBackground: company.onBackgroundColor,
          surface: company.surfaceColor,
          onSurface: company.onSurfaceColor,
          surfaceVariant: company.surfaceVariantColor,
          onSurfaceVariant: company.onSurfaceVariantColor,
          outline: company.outlineColor,
          outlineVariant: company.outlineVariantColor,
          shadow: company.shadowColor,
          scrim: company.scrimColor,
          inverseSurface: company.inverseSurfaceColor,
          inverseOnSurface: company.inverseOnSurfaceColor,
          inversePrimary: company.inversePrimaryColor,
        },
        paletteDark: {
          primaryDark: company.primaryColorDark,
          onPrimaryDark: company.onPrimaryColorDark,
          primaryContainerDark: company.primaryContainerColorDark,
          onPrimaryContainerDark: company.onPrimaryContainerColorDark,
          secondaryDark: company.secondaryColorDark,
          onSecondaryDark: company.onSecondaryColorDark,
          secondaryContainerDark: company.secondaryContainerColorDark,
          onSecondaryContainerDark: company.onSecondaryContainerColorDark,
          tertiaryDark: company.tertiaryColorDark,
          onTertiaryDark: company.onTertiaryColorDark,
          tertiaryContainerDark: company.tertiaryContainerColorDark,
          onTertiaryContainerDark: company.onTertiaryContainerColorDark,
          errorDark: company.errorColorDark,
          onErrorDark: company.onErrorColorDark,
          errorContainerDark: company.errorContainerColorDark,
          onErrorContainerDark: company.onErrorContainerColorDark,
          backgroundDark: company.backgroundColorDark,
          onBackgroundDark: company.onBackgroundColorDark,
          surfaceDark: company.surfaceColorDark,
          onSurfaceDark: company.onSurfaceColorDark,
          surfaceVariantDark: company.surfaceVariantColorDark,
          onSurfaceVariantDark: company.onSurfaceVariantColorDark,
          outlineDark: company.outlineColorDark,
          outlineVariantDark: company.outlineVariantColorDark,
          shadowDark: company.shadowColorDark,
          scrimDark: company.scrimColorDark,
          inverseSurfaceDark: company.inverseSurfaceColorDark,
          inverseOnSurfaceDark: company.inverseOnSurfaceColorDark,
          inversePrimaryDark: company.inversePrimaryColorDark,
          },
        typography: {
          fontFamily: company.font || "Inter, sans-serif",
        },
      },
      navigation,
      layout: initialLayout,
      lazyLoadSectionsUrl: lazyLoadSectionsUrl,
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
    console.error(error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}