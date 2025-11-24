import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import crypto from 'crypto'

// --- 1. NEW HELPER: Recursive Category Lookup ---
// This ensures we find Eten -> Dranken -> Wijn
async function getRecursiveCategoryIds(payload: any, slug: string) {
  // Find the main category first
  const mainCat = await payload.find({
    collection: 'categories',
    where: { slug: { equals: slug } },
    depth: 0,
  })

  if (mainCat.docs.length === 0) return []

  const mainId = mainCat.docs[0].id
  const allCategoryIds = [mainId]
  
  // List of parents to check in the next loop
  let parentsToCheck = [mainId]

  // Keep looping until we hit the bottom of the tree
  while (parentsToCheck.length > 0) {
    const children = await payload.find({
      collection: 'categories',
      where: { parent: { in: parentsToCheck } },
      limit: 1000,
      depth: 0,
    })

    if (children.docs.length > 0) {
      const childIds = children.docs.map((child: any) => child.id)
      allCategoryIds.push(...childIds)
      parentsToCheck = childIds
    } else {
      parentsToCheck = []
    }
  }

  return allCategoryIds
}
// --------------------------------------------------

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
  const validStyles: Array<CtaLink['cornerStyle']> = ['round', 'square', 'custom'];
  if (cornerStyle && validStyles.includes(cornerStyle as CtaLink['cornerStyle'])) {
    return cornerStyle as CtaLink['cornerStyle'];
  }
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

  if (supportsAvif && image.sizes?.[avifSize]?.url) {
    return image.sizes[avifSize].url;
  }
  if (image.sizes?.[webpSize]?.url) {
    return image.sizes[webpSize].url;
  }
  return image.url || null;
}

function isMobileDevice(userAgent: string | null): boolean {
  if (!userAgent) return false;
  return /(android|iphone|ipad|ipod|windows phone|iemobile|mobile|mobi)/i.test(userAgent) &&
         !/(tablet|kindle|playbook|silk)|(windows nt|macintosh|x11|linux|cros)/i.test(userAgent);
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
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

    // 1. Find the page
    const pages = await payload.find({
      collection: 'pages',
      where: {
        slug: { equals: slug },
        'company.apiKey': { equals: apiKey },
        _status: { equals: 'published' },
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
      return NextResponse.json({ error: 'Company missing' }, { status: 404 });
    }

    // 2. Fetch extra data (Header, Brands, Categories, Tags) in parallel
    const [headers] = await Promise.all([
        payload.find({
            collection: 'headers',
            where: { company: { equals: company.id } },
            limit: 1,
            depth: 3,
        }),
    ]);

    const header = headers.docs.length > 0 ? headers.docs[0] : null;

    // 3. Process navigation
    const navigation = header?.navItems?.map((item: any) => {
      if (item.blockType === 'link' && item.link?.label) {
        let href = null;
        if (item.link.type === 'custom') href = item.link.url;
        else if (item.link.type === 'reference' && typeof item.link.reference === 'object') {
           href = `/${item.link.reference.value?.slug}`;
        }
        return { label: item.link.label, href, type: 'link' };
      }
      if (item.blockType === 'cartIcon') return { label: 'Cart', href: item.href, type: 'cart' };
      if (item.blockType === 'loginButton') return { label: item.label || 'Login', href: '/login', type: 'login' };
      return null;
    }).filter(Boolean) || [];

    // 4. Construct response basics
    const logoObject = (header && typeof header.logo === 'object') ? header.logo : (typeof company.logo === 'object' ? company.logo : null);
    const logoUrl = getImageUrl(logoObject, 'thumbnail', supportsAvif);
    const ogImageUrl = getImageUrl(page.meta?.image, 'og', supportsAvif) || "/images/social-og-card.webp";
    const logoThumbhash = logoObject?.thumbhash || null;

    const response: any = {
      page: {
        slug: page.slug,
        meta: {
          title: page.meta?.title || "Cuisine Clément",
          description: page.meta?.description || "",
          ogImage: { alt: "OG", url: ogImageUrl }
        }
      },
      site: {
        name: company.name,
        logo: logoUrl ? { url: logoUrl, thumbhash: logoThumbhash } : null,
      },
      navigation: navigation,
      layout: [],
       themeUrl: '/api/store/theme', 
      lazyLoadSectionsUrl: '',
    }

    // 5. TRANSFORM BLOCKS
    const transformBlock = async (block: any) => {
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
                    if (typeof p !== 'object' || p === null) return null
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
              categories:
                (
                  Array.isArray(block.categories)
                    ? block.categories.map((c: any) => {
                        if (typeof c !== 'object' || c === null) return null
                        const mediaObject = (typeof c.picture === 'object' && c.picture !== null) ? c.picture : null;
                        return {
                          id: c.id,
                          thumbhash: mediaObject?.thumbhash || null,
                        }
                      })
                    : []
                ).filter(Boolean) || [],
            },
          };
       case 'breadcrumb':
          return {
            component: 'BreadcrumbBlock',
            props: {
              color: block.color,
              title: page.title || slug, 
            },
          };
        case 'productFilter':
          const labels = block.filterLabels || {};
          
          return {
            component: 'ProductFilterBlock',
            props: {
              showPriceFilter: block.showPriceFilter,
              showBrandFilter: block.showBrandFilter,
              showCategoryFilter: block.showCategoryFilter,
              showTagFilter: block.showTagFilter,
              labels: {
                title: labels.title || 'Filters',
                price: labels.priceLabel || 'Prijs',
                brand: labels.brandLabel || 'Merk',
                brandPlaceholder: labels.brandPlaceholder || 'Alle merken',
                category: labels.categoryLabel || 'Categorie',
                categoryPlaceholder: labels.categoryPlaceholder || 'Alle categorieën',
                tags: labels.tagsLabel || 'Tags',
                tagsPlaceholder: labels.tagsPlaceholder || 'Zoek tags...',
                apply: labels.applyButtonText || 'Toepassen',
                reset: labels.resetButtonText || 'Reset',
              }
            },
          };
      case 'categoryPills':
  return {
    component: 'CategoryPillsBlock',
    props: {
      headline: block.headline,
      // 👇 DATA CLEANUP: Only map the specific fields we need
      categories: Array.isArray(block.categories)
        ? block.categories.map((c: any) => {
            // Safety check
            if (typeof c !== 'object' || c === null) return null;
            
            return {
              id: c.id,
              title: c.title,
              slug: c.slug,
              // We purposefully DO NOT return 'picture', 'parent', or 'breadcrumbs'
            };
          }).filter(Boolean) // Remove any nulls
        : [],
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
        
        // --- UPDATED: Product Grid Logic ---
        case 'productGrid':
          const categoryObject = typeof block.category === 'object' ? block.category : null;
          let initialProducts: any[] = [];

          if (categoryObject) {
             try {
                // 1. RECURSIVE ID LOOKUP (Eten -> Dranken -> Wijn)
                // This fixes the issue of missing grandchildren products
                const catIds = await getRecursiveCategoryIds(payload, categoryObject.slug);

                // 2. Fetch the first 20 products in those categories
                const productsQuery = await payload.find({
                    collection: 'products',
                    where: {
                        and: [
                            { status: { equals: 'published' } },
                            { categories: { in: catIds } }
                        ]
                    },
                    limit: 20,
                    depth: 1, 
                    sort: '-createdAt',
                });

                initialProducts = productsQuery.docs.map((p: any) => {
                    const media = (Array.isArray(p.media) ? p.media[0] : p.media) as any;
                    return {
                        id: p.id,
                        thumbhash: media?.thumbhash || null
                    };
                });
             } catch (e) {
                console.error("Error pre-fetching products:", e);
             }
          }

          return {
            component: 'ProductGrid',
            props: {
              headline: block.headline,
              categorySlug: categoryObject?.slug || null,
              initialProducts: initialProducts, 
            },
          };
        // ----------------------------------

        default:
          return null;
      }
    };

    // Process Layout
    const transformSection = async (section: any) => {
      if (section.blockType !== 'section' || !section.blocks) return null;

      const mappedBlocks = (await Promise.all(section.blocks.map(transformBlock))).filter(Boolean);
      
      if(mappedBlocks.length === 0) return null;

      return {
        component: 'Section',
        props: {
          padding: section.padding,
          backgroundColor: section.backgroundColor,
          gridColumns: section.gridConfig ? parseInt(section.gridConfig.split('-')[0], 10) : 1
        },
        children: mappedBlocks,
      };
    };

    let allSections: any[] = [];
    
    if (Array.isArray(page.layout) && page.layout.length > 0) {
      if (page.layout[0]?.blockType === 'section') {
        allSections = (await Promise.all(page.layout.map(transformSection))).filter(Boolean);
      } else {
        const flatBlocks = (await Promise.all(page.layout.map(transformBlock))).filter(Boolean);
        if (flatBlocks.length > 0) {
          allSections = [{
            component: 'Section',
            props: { padding: { top: 'medium', bottom: 'medium' }, gridColumns: 1 },
            children: flatBlocks
          }];
        }
      }
    }

    if (isMobile) {
      if (allSections.length > 0) response.layout = [allSections[0]];
      response.lazyLoadSectionsUrl = `/api/page/${slug}/remaining-mobile-sections`;
    } else {
        response.layout = allSections; 
        response.lazyLoadSectionsUrl = `/api/page/${slug}/footer-section`;
    }

    const body = JSON.stringify(response);
    const etag = crypto.createHash('sha1').update(body).digest('hex');
    if (req.headers.get('if-none-match') === etag) return new NextResponse(null, { status: 304 });

    const res = NextResponse.json(response);
    res.headers.set('ETag', etag);
    return res;

  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}