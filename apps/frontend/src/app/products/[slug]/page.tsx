import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { RichTextParser } from '@/components/ui/RichTextParser';
import { AddToCartControl } from '@/components/products/AddToCartControl'; 
import Link from 'next/link';

// --- 1. THEME LOGIC (Updated to match your API response) ---
function DynamicStyles({ theme }: { theme: any }) {
  // Your API returns 'lightScheme', not 'palette'. Let's handle both just in case.
  const scheme = theme?.lightScheme || theme?.palette || {};
  
  const toKebabCase = (str: string) => str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  
  // Maps API keys (primaryContainer) to CSS vars (--primary-container)
  const generateVars = (p: any) => Object.entries(p)
    .map(([k, v]) => `--${toKebabCase(k)}: ${v};`)
    .join('\n');
  
  const css = `
    :root { ${generateVars(scheme)} } 
    body { background-color: var(--background); color: var(--on-background); }
  `;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

// --- Data Fetching ---
async function getProductData(slug: string) {
  const headersList = await headers();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

  const res = await fetch(`${apiUrl}/api/store/products/${slug}`, {
    headers: { 
      'Accept': 'application/json',
      'NEXT_PUBLIC_API_KEY': apiKey
    },
    next: { revalidate: 60, tags: [`product-${slug}`] } // Added cache tag for future revalidation
  });

  if (!res.ok) return null;
  const data = await res.json();

  // Fetch Theme if needed
  if (!data.theme && data.themeUrl) {
    try {
      const themeRes = await fetch(`${apiUrl}${data.themeUrl}`, {
        headers: { 'Accept': 'application/json', 'NEXT_PUBLIC_API_KEY': apiKey },
        cache: 'force-cache' // Cache themes longer
      });
      if (themeRes.ok) data.theme = await themeRes.json();
    } catch(e) { console.error(e); }
  }

  return data;
}

// --- Page Component ---
export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getProductData(slug);

  if (!data || !data.product) notFound();

  const { product, site, navigation, theme } = data;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const mainImageUrl = product.images?.[0]?.url ? `${apiUrl}${product.images[0].url}` : null;

  // --- 2. DYNAMIC BACK LINK LOGIC ---
  const primaryCategory = product.categories?.[0];
  
  // If we know the category (e.g. Wijn), link back to the filtered grid.
  // Otherwise, fallback to the main listing page.
  const backLink = primaryCategory 
    ? `/catering?category=${primaryCategory.slug}` 
    : '/catering'; 
  
  const backLabel = primaryCategory 
    ? `Terug naar ${primaryCategory.title}` 
    : 'Terug naar Catering';

  // --- 3. SEO SCHEMA (Google Rich Snippets) ---
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: mainImageUrl ? [mainImageUrl] : [],
    description: product.meta?.description || product.name,
    sku: product.sku,
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'EUR',
      availability: product.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
    }
  };

  return (
    <>
      <DynamicStyles theme={theme} />
      
      {/* Inject SEO Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="min-h-screen" style={{ backgroundColor: 'var(--background)', color: 'var(--on-background)' }}>
        
        <Header navigation={navigation} logo={site.logo} />

        <main className="container mx-auto px-4 py-12 max-w-7xl">
          
          {/* Dynamic Breadcrumb */}
          <div className="mb-8">
            <Link href={backLink} className="text-sm font-medium opacity-60 hover:opacity-100 hover:underline">
              ← {backLabel}
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
            
            {/* Left: Image */}
            <div className="flex flex-col gap-4">
              <div className="aspect-square rounded-2xl overflow-hidden bg-[var(--surface)] shadow-sm relative border" style={{ borderColor: 'var(--outline-variant)' }}>
                {mainImageUrl && (
                  <img 
                    src={mainImageUrl} 
                    alt={product.name} 
                    className="w-full h-full object-cover"
                    // Consider adding thumbhash blur here if available in data
                  />
                )}
              </div>
            </div>

            {/* Right: Details */}
            <div className="flex flex-col">
              
              {/* Category Label */}
              {product.categories?.[0] && (
                <Link 
                  href={`/catering?category=${product.categories[0].slug}`}
                  className="mb-4 inline-block px-3 py-1 text-xs font-bold uppercase tracking-wide rounded-full w-fit hover:brightness-95 transition-all"
                  style={{ backgroundColor: 'var(--surface-variant)', color: 'var(--on-surface-variant)' }}
                >
                  {product.categories[0].title}
                </Link>
              )}

              <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight font-serif">
                {product.name}
              </h1>

              <div className="text-3xl font-medium mb-8" style={{ color: 'var(--primary)' }}>
                €{product.price?.toFixed(2)}
              </div>

              {/* Client Component for Cart Logic */}
              <AddToCartControl 
                product={{
                  id: product.id,
                  name: product.name,
                  price: product.price || 0,
                  slug: product.slug,
                  image: mainImageUrl || undefined,
                  sku: product.sku,
                  stock: product.stock
                }}
              />

              {/* Rich Text Description */}
              <div className="prose max-w-none mt-8">
                <h3 className="text-xl font-bold mb-4 border-b pb-2" style={{ borderColor: 'var(--outline-variant)' }}>
                  Beschrijving
                </h3>
                <RichTextParser content={product.description} />
              </div>

            </div>
          </div>
        </main>
      </div>
    </>
  );
}