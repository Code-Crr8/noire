import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

// Helper to get image URL (copied from your pagedata logic)
function getImageUrl(image: any, sizeName: string): string | null {
  if (typeof image !== 'object' || image === null) return null;
  // Prefer WebP for frontend
  return image.sizes?.[`${sizeName}_webp`]?.url || image.url || null;
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  const payload = await getPayload({ config: configPromise })

  try {
    // 1. Fetch Product
    const result = await payload.find({
      collection: 'products',
      where: { slug: { equals: slug } },
      limit: 1,
      depth: 2, 
    })

    if (!result.docs[0]) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 })
    }

    const product = result.docs[0]
    
    // 2. Get Company (needed for Header/Theme lookup)
    const company = (typeof product.company === 'object' && product.company) ? product.company : null;
    
    // 3. Fetch Header (Navigation) based on Company
    let header = null;
    if (company) {
      const headers = await payload.find({
        collection: 'headers',
        where: { company: { equals: company.id } },
        limit: 1,
        depth: 2,
      });
      header = headers.docs[0] || null;
    }

    // 4. Process Navigation
    const navigation = header?.navItems?.map((item: any) => {
      if (item.blockType === 'link' && item.link?.label) {
        let href = '/';
        if (item.link.type === 'custom') href = item.link.url;
        else if (item.link.type === 'reference') href = `/${item.link.reference.value?.slug}`;
        
        return { label: item.link.label, href, type: 'link' };
      }
      if (item.blockType === 'cartIcon') return { label: 'Cart', href: '/cart', type: 'cart' };
      if (item.blockType === 'loginButton') return { label: 'Login', href: '/login', type: 'login' };
      return null;
    }).filter(Boolean) || [];

    // 5. Site Logo
    const logoObject = (header?.logo && typeof header.logo === 'object') ? header.logo : null;
    const logoUrl = getImageUrl(logoObject, 'thumbnail');

    // 6. Price Logic (Simple)
    const productType = product.productType?.[0];
    const price = productType?.blockType === 'simple' ? productType.price : 0;

    // --- CONSTRUCT RESPONSE ---
    // This matches the structure your 'Page' component expects
    const response = {
      page: {
        slug: product.slug,
        meta: {
          title: product.name,
          description: `Buy ${product.name} online`,
          ogImage: { url: getImageUrl(product.media?.[0], 'og') }
        }
      },
      site: {
        name: company?.name || 'Cuisine Clement',
        logo: logoUrl ? { url: logoUrl, thumbhash: logoObject?.thumbhash } : null,
      },
      navigation,
      // The Product Data
      product: {
        id: product.id,
        name: product.name,
        price,
        description: product.description, // Rich Text JSON
        images: product.media || [],
        categories: product.categories || [],
      },
      // The Theme URL (Critical for DynamicStyles)
      themeUrl: '/api/store/theme', 
    };

    return NextResponse.json(response, {
      status: 200,
      headers: { 
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*' 
      }
    })

  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json({ error: 'Server Error' }, { status: 500 })
  }
}