import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { RichTextParser } from '@/components/ui/RichTextParser';
import { AddToCartControl } from '@/components/products/AddToCartControl'; 
import Link from 'next/link';
import { OrderSuccessManager } from '@/components/layout/OrderSuccessManager';
import { Suspense } from 'react';

// --- 1. ROBUST THEME GENERATOR (Matches your Layout logic) ---
function DynamicStyles({ theme }: { theme: any }) {
  const light = theme?.lightScheme || {};
  const dark = theme?.darkScheme || {};
  const rawFont = theme?.typography?.fontFamily || 'Inter';

  // Font Loading Logic
  const isGeneric = ['sans-serif', 'serif', 'monospace', 'inherit'].includes(rawFont.toLowerCase());
  const isInter = rawFont.toLowerCase() === 'inter';
  
  let fontImport = null;
  if (!isGeneric && !isInter) {
    const fontName = rawFont.replace(/\s+/g, '+');
    const googleFontUrl = `https://fonts.googleapis.com/css2?family=${fontName}:wght@400;500;700&display=swap`;
    fontImport = <link rel="stylesheet" href={googleFontUrl} />;
  }

  // CSS Variable Generators
  const toCssVar = (key: string, value: string) => {
    const kebab = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    return `--md-sys-color-${kebab}: ${value};`;
  };

  const generateCss = (scheme: any) => {
    return Object.entries(scheme)
      .map(([key, value]) => toCssVar(key, value as string))
      .join('\n');
  };

  const css = `
    :root {
      ${generateCss(light)}
      --font-family: '${rawFont}', sans-serif;
    }
    /* Support manual Dark Mode toggling */
    html.dark {
      ${generateCss(dark)}
    }
    body {
      font-family: var(--font-family);
      background-color: var(--md-sys-color-background);
      color: var(--md-sys-color-on-background);
      transition: background-color 0.3s ease, color 0.3s ease;
    }
  `;
  
  return (
    <>
      {fontImport}
      <style dangerouslySetInnerHTML={{ __html: css }} />
    </>
  );
}

// --- Data Fetching ---
async function getProductData(slug: string) {
  const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

  const res = await fetch(`${apiUrl}/api/store/products/${slug}`, {
    headers: { 
      'Accept': 'application/json',
      'NEXT_PUBLIC_API_KEY': apiKey
    },
    next: { revalidate: 60, tags: [`product-${slug}`] }
  });

  if (!res.ok) return null;
  const data = await res.json();

  if (!data.theme && data.themeUrl) {
    try {
      let themeUrl = data.themeUrl;
      if (themeUrl.startsWith('/')) themeUrl = `${apiUrl}${themeUrl}`;
      
      const themeRes = await fetch(themeUrl, {
        headers: { 'Accept': 'application/json', 'NEXT_PUBLIC_API_KEY': apiKey },
        next: { revalidate: 3600 } 
      });
      if (themeRes.ok) data.theme = await themeRes.json();
    } catch(e) { console.error(e); }
  }

  return data;
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getProductData(slug);

  if (!data || !data.product) notFound();

  const { product, site, navigation, theme } = data;
  const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';
  const mainImageUrl = product.images?.[0]?.url ? `${apiUrl}${product.images[0].url}` : null;

  // Breadcrumb Logic
  const primaryCategory = product.categories?.[0];
  const backLink = primaryCategory ? `/catering?category=${primaryCategory.slug}` : '/catering'; 
  const backLabel = primaryCategory ? `Terug naar ${primaryCategory.title}` : 'Terug naar Catering';

  // SEO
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="min-h-screen" style={{ backgroundColor: 'var(--md-sys-color-background)', color: 'var(--md-sys-color-on-background)' }}>
        
        <Suspense fallback={null}>
          <OrderSuccessManager />
        </Suspense>

        <Header navigation={navigation} logo={site.logo} />

        <main className="container mx-auto px-4 py-12 max-w-7xl">
          
          {/* Breadcrumb: Uses on-surface-variant (M3 Standard for secondary text) */}
          <div className="mb-8">
            <Link 
              href={backLink} 
              className="text-sm font-medium hover:underline flex items-center gap-1 transition-colors"
              style={{ color: 'var(--md-sys-color-on-surface-variant)' }}
            >
              ← {backLabel}
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20">
            
            {/* Left: Image */}
            <div className="flex flex-col gap-4">
              <div 
                className="aspect-square rounded-2xl overflow-hidden shadow-sm relative border" 
                style={{ 
                  backgroundColor: 'var(--md-sys-color-surface-container-highest)', // M3 Placeholder Color
                  borderColor: 'var(--md-sys-color-outline-variant)' 
                }}
              >
                {mainImageUrl && (
                  <img 
                    src={mainImageUrl} 
                    alt={product.name} 
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>

            {/* Right: Details */}
            <div className="flex flex-col">
              
              {/* Category Label (M3 Chip Style) */}
              {product.categories?.[0] && (
                <Link 
                  href={`/catering?category=${product.categories[0].slug}`}
                  className="mb-4 inline-block px-4 py-1.5 text-xs font-bold uppercase tracking-wide rounded-full w-fit hover:brightness-95 transition-all"
                  style={{ 
                    // Use Secondary Container for chips (Standard M3)
                    backgroundColor: 'var(--md-sys-color-secondary-container)', 
                    color: 'var(--md-sys-color-on-secondary-container)' 
                  }}
                >
                  {product.categories[0].title}
                </Link>
              )}

              {/* Title: High Emphasis */}
              <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight" style={{ color: 'var(--md-sys-color-on-background)' }}>
                {product.name}
              </h1>

              {/* Price: Primary Color */}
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

              {/* Rich Text Description */}
              <div className="prose max-w-none mt-10">
                <h3 className="text-xl font-bold mb-4 border-b pb-2" style={{ color: 'var(--md-sys-color-on-surface)', borderColor: 'var(--md-sys-color-outline-variant)' }}>
                  Beschrijving
                </h3>
                
                {/* 
                   Wrap RichText in a div that overrides Tailwind Typography defaults 
                   so paragraphs match the theme in Dark Mode.
                */}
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