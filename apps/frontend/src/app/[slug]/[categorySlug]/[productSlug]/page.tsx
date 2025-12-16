import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { RichTextParser } from '@/components/ui/RichTextParser';
import { AddToCartControl } from '@/components/products/AddToCartControl'; 
import Link from 'next/link';
import { OrderSuccessManager } from '@/components/layout/OrderSuccessManager';
import { Suspense } from 'react';

// --- THEME LOGIC ---
interface ColorScheme { [key: string]: string; }
interface Theme { lightScheme: ColorScheme; darkScheme: ColorScheme; typography: { fontFamily: string }; }

function DynamicStyles({ theme }: { theme: Theme }) {
  const light = theme?.lightScheme || {};
  const dark = theme?.darkScheme || {};
  const rawFont = theme?.typography?.fontFamily || 'Inter';

  const isGeneric = ['sans-serif', 'serif', 'monospace', 'inherit'].includes(rawFont.toLowerCase());
  const isInter = rawFont.toLowerCase() === 'inter';
  
  let fontImport = null;
  if (!isGeneric && !isInter) {
    const fontName = rawFont.replace(/\s+/g, '+');
    const googleFontUrl = `https://fonts.googleapis.com/css2?family=${fontName}:wght@400;500;700&display=swap`;
    fontImport = <link rel="stylesheet" href={googleFontUrl} />;
  }

  const toCssVar = (key: string, value: string) => {
    const kebab = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    return `--md-sys-color-${kebab}: ${value};`;
  };
  const generateCss = (scheme: ColorScheme) => Object.entries(scheme).map(([key, value]) => toCssVar(key, value)).join('\n');

  const css = `
    :root { ${generateCss(light)} --font-family: '${rawFont}', sans-serif; }
    html.dark { ${generateCss(dark)} }
    body { font-family: var(--font-family); background-color: var(--md-sys-color-background); color: var(--md-sys-color-on-background); }
  `;
  
  return <><style dangerouslySetInnerHTML={{ __html: css }} />{fontImport}</>;
}

// --- DATA FETCHING ---
async function getProductData(productSlug: string) {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

  const res = await fetch(`${apiUrl}/api/store/products/${productSlug}`, {
    headers: { 'Accept': 'application/json', 'NEXT_PUBLIC_API_KEY': apiKey },
    next: { revalidate: 60, tags: [`product-${productSlug}`] }
  });

  if (!res.ok) return null;
  const data = await res.json();

  if (!data.theme && data.themeUrl) {
    let themeUrl = data.themeUrl;
    if (themeUrl.startsWith('/')) {
      themeUrl = `${apiUrl}${themeUrl}`;
    }
    try {
      const themeRes = await fetch(themeUrl, {
        headers: {
          'Accept': 'application/json',
          'NEXT_PUBLIC_API_KEY': apiKey,
        },
        next: { revalidate: 3600 }
      });
      if (themeRes.ok) {
        let themeData = await themeRes.json();
        // Normalize theme data
        if (themeData.palette && themeData.paletteDark) {
          themeData = {
            lightScheme: themeData.palette,
            darkScheme: themeData.paletteDark,
            typography: themeData.typography,
          };
        }
        data.theme = themeData;
      }
    } catch (e) {
      console.error('Error fetching theme:', e);
    }
  }

  return data;
})

export async function generateMetadata({ params }: { params: Promise<{ productSlug: string }> }) {
  const { productSlug } = await params;
  const data = await getProductData(productSlug);
  if (!data || !data.product) return { title: 'Product Not Found' };
  return {
    title: data.product.name,
    description: data.product.meta?.description || data.product.name,
  };
}

// --- MAIN PAGE ---
export default async function DeepProductPage({ 
  params 
}: { 
  params: Promise<{ slug: string, categorySlug: string, productSlug: string }> 
}) {
  const { slug, categorySlug, productSlug } = await params;
  
  const data = await getProductData(productSlug);
  if (!data || !data.product) notFound();

  const { product, site, navigation, theme } = data;
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const mainImageUrl = product.images?.[0]?.url ? `${apiUrl}${product.images[0].url}` : null;

  // --- SMART BREADCRUMBS ---
  const shopLabel = slug.charAt(0).toUpperCase() + slug.slice(1); // "Catering"
  
  // Get Category Info
  const primaryCat = product.categories?.[0]; // The main category (e.g. Wijn)
  
  // Get Parents (API returns: Artikelen -> Drank)
  // We handle the case where breadcrumbs might be null/empty
  const parentCrumbs = primaryCat?.parent?.breadcrumbs || primaryCat?.breadcrumbs || [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: mainImageUrl ? [mainImageUrl] : [],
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="min-h-screen" style={{ backgroundColor: 'var(--md-sys-color-background)', color: 'var(--md-sys-color-on-background)' }}>
        
        <Suspense fallback={null}>
          <OrderSuccessManager />
        </Suspense>

        <Header navigation={navigation} logo={site.logo} />

        <main className="container mx-auto px-4 py-12 max-w-7xl">
          
          {/* 👇 IMPROVED BREADCRUMB UI */}
          <nav className="mb-8 flex flex-wrap items-center gap-2 text-sm font-medium" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
            
            {/* 1. Shop Root (Catering) */}
            <Link href={`/${slug}`} className="hover:underline hover:text-[var(--md-sys-color-primary)] transition-colors">
              {shopLabel}
            </Link>
            <span className="opacity-40">/</span>

            {/* 2. Dynamic Parents (Drank) */}
            {parentCrumbs.map((crumb: any, i: number) => {
              // API gives: "/artikelen/drank" -> We want "drank"
              const parts = crumb.url.split('/').filter(Boolean);
              const segment = parts[parts.length - 1]; // "drank"
              const link = `/${slug}/${segment}`; // "/catering/drank"

              // Don't link if it's the generic 'Artikelen' root which might not exist in your route
              if (segment === 'artikelen') return null;

              return (
                <div key={i} className="flex items-center gap-2">
                  <Link href={link} className="hover:underline hover:text-[var(--md-sys-color-primary)] transition-colors">
                    {crumb.label}
                  </Link>
                  <span className="opacity-40">/</span>
                </div>
              );
            })}

            {/* 3. Current Category (Wijn) */}
            <Link href={`/${slug}/${categorySlug}`} className="hover:underline hover:text-[var(--md-sys-color-primary)] transition-colors">
              {categorySlug.charAt(0).toUpperCase() + categorySlug.slice(1)}
            </Link>
            <span className="opacity-40">/</span>

            {/* 4. Product Name */}
            <span className="font-bold truncate max-w-[200px] sm:max-w-none" style={{ color: 'var(--md-sys-color-on-surface)' }}>
              {product.name}
            </span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
            {/* Left: Image */}
            <div className="flex flex-col gap-4">
              <div 
                className="aspect-square rounded-2xl overflow-hidden shadow-sm relative border" 
                style={{ 
                  backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                  borderColor: 'var(--md-sys-color-outline-variant)' 
                }}
              >
                {mainImageUrl && (
                  <img src={mainImageUrl} alt={product.name} className="w-full h-full object-cover" />
                )}
              </div>
            </div>

            {/* Right: Details */}
            <div className="flex flex-col">
              {/* Category Pill */}
              <Link 
                href={`/${slug}/${categorySlug}`}
                className="mb-4 inline-block px-4 py-1.5 text-xs font-bold uppercase tracking-wide rounded-full w-fit hover:brightness-95 transition-all"
                style={{ 
                  backgroundColor: 'var(--md-sys-color-secondary-container)', 
                  color: 'var(--md-sys-color-on-secondary-container)' 
                }}
              >
                {categorySlug}
              </Link>

              <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight font-serif" style={{ color: 'var(--md-sys-color-on-surface)' }}>
                {product.name}
              </h1>

              <div className="text-3xl font-medium mb-8" style={{ color: 'var(--md-sys-color-primary)' }}>
                €{product.price?.toFixed(2)}
              </div>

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

              <div className="prose max-w-none mt-10">
                <h3 className="text-xl font-bold mb-4 border-b pb-2" style={{ color: 'var(--md-sys-color-on-surface)', borderColor: 'var(--md-sys-color-outline-variant)' }}>
                  Beschrijving
                </h3>
                <div style={{ 
                  '--tw-prose-body': 'var(--md-sys-color-on-surface-variant)',
                  '--tw-prose-headings': 'var(--md-sys-color-on-surface)',
                  '--tw-prose-bold': 'var(--md-sys-color-on-surface)',
                } as React.CSSProperties}>
                  <RichTextParser content={product.description} />
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}