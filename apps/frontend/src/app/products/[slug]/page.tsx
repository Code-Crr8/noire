import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { RichTextParser } from '@/components/ui/RichTextParser';
import { AddToCartControl } from '@/components/products/AddToCartControl'; // Import the new component
import Link from 'next/link';
// --- Types & Defaults ---
const DEFAULT_THEME = {
  palette: { primary: '#000', onPrimary: '#FFF', background: '#FFF', onBackground: '#000', surface: '#FFF', onSurface: '#000', outline: '#ccc' },
  typography: { fontFamily: 'Inter' }
};

// --- Dynamic Styles (Copied from your main page logic) ---
function DynamicStyles({ theme }: { theme: any }) {
  const safeTheme = theme?.palette ? theme : DEFAULT_THEME;
  const { palette } = safeTheme;
  const toKebabCase = (str: string) => str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  const generateVars = (p: any) => Object.entries(p).map(([k, v]) => `--${toKebabCase(k)}: ${v};`).join('\n');
  
  const css = `:root { ${generateVars(palette)} } body { background-color: var(--background); color: var(--on-background); }`;
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

// --- Data Fetching ---
async function getProductData(slug: string) {
  const headersList = await headers();
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

  // 1. Fetch Product Page Wrapper
  const res = await fetch(`${apiUrl}/api/store/products/${slug}`, {
    headers: { 
      'Accept': 'application/json',
      'NEXT_PUBLIC_API_KEY': apiKey
    },
    next: { revalidate: 60 }
  });

  if (!res.ok) return null;
  const data = await res.json();

  // 2. Fetch Theme if needed
  if (!data.theme && data.themeUrl) {
    try {
      const themeRes = await fetch(`${apiUrl}${data.themeUrl}`, {
        headers: { 'Accept': 'application/json', 'NEXT_PUBLIC_API_KEY': apiKey },
        cache: 'no-store'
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

  return (
    <>
      <DynamicStyles theme={theme} />
      <div className="min-h-screen" style={{ backgroundColor: 'var(--background)', color: 'var(--on-background)' }}>
        
        {/* Header */}
        <Header navigation={navigation} logo={site.logo} />

        <main className="container mx-auto px-4 py-12 max-w-7xl">
          
          {/* Breadcrumb */}
          <div className="mb-8">
            <Link href="/catering" className="text-sm font-medium opacity-60 hover:opacity-100 hover:underline">
  ← Terug naar Catering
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
                  />
                )}
              </div>
            </div>

            {/* Right: Details */}
            <div className="flex flex-col">
              
              {/* Category Label */}
              {product.categories?.[0] && (
                <span className="mb-4 inline-block px-3 py-1 text-xs font-bold uppercase tracking-wide rounded-full w-fit"
                  style={{ backgroundColor: 'var(--surface-variant)', color: 'var(--on-surface-variant)' }}>
                  {product.categories[0].title}
                </span>
              )}

              <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight font-serif">
                {product.name}
              </h1>

              <div className="text-3xl font-medium mb-8" style={{ color: 'var(--primary)' }}>
                €{product.price?.toFixed(2)}
              </div>

              {/* Add to Cart Control (Client Component) */}
<AddToCartControl 
  product={{
    id: product.id,
    name: product.name,
    price: product.price || 0,
    slug: product.slug,
    image: mainImageUrl || undefined,
    // Pass the new fields
    sku: product.sku,
    stock: product.stock
  }}
/>

              {/* Rich Text Description */}
              <div className="prose max-w-none">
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