import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { Header } from '@/components/layout/header';
import { Section } from '@/components/layout/Section';
import { BlockRenderer } from '@/components/BlockRenderer';
import { FilterProvider } from '@/providers/FilterProvider';
import { Suspense, cache } from 'react';
import { OrderSuccessManager } from '@/components/layout/OrderSuccessManager';

// --- Re-use your Types & Styles logic ---
// (You can move these to a separate file like 'lib/theme.ts' later to avoid duplication, 
// but for now, you can copy the DynamicStyles function and Interfaces here)

interface ColorScheme { [key: string]: string; }
interface Theme { lightScheme: ColorScheme; darkScheme: ColorScheme; typography: { fontFamily: string }; }
interface Block { component: string; props: Record<string, unknown>; }
interface LayoutSection { props: Record<string, unknown>; children: Block[]; }

function DynamicStyles({ theme }: { theme: Theme }) {
  const light = theme?.lightScheme || {};
  const dark = theme?.darkScheme || {};
  const rawFont = theme?.typography?.fontFamily || 'Inter';

  // Font Loading
  const isGeneric = ['sans-serif', 'serif', 'monospace', 'inherit'].includes(rawFont.toLowerCase());
  const isInter = rawFont.toLowerCase() === 'inter';
  let fontImport = null;
  if (!isGeneric && !isInter) {
    const fontName = rawFont.replace(/\s+/g, '+');
    const googleFontUrl = `https://fonts.googleapis.com/css2?family=${fontName}:wght@400;500;700&display=swap`;
    fontImport = <link rel="stylesheet" href={googleFontUrl} />;
  }

  // CSS Gen
  const toCssVar = (key: string, value: string) => {
    const kebab = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    return `--md-sys-color-${kebab}: ${value};`;
  };
  const generateCss = (scheme: ColorScheme) => Object.entries(scheme).map(([k, v]) => toCssVar(k, v)).join('\n');

  const css = `
    :root { ${generateCss(light)} --font-family: '${rawFont}', sans-serif; }
    html.dark { ${generateCss(dark)} }
    body { font-family: var(--font-family); background-color: var(--md-sys-color-background); color: var(--md-sys-color-on-background); }
  `;
  
  return <><style dangerouslySetInnerHTML={{ __html: css }} />{fontImport}</>;
}

// --- Data Fetching ---
const getPageData = cache(async (slug: string) => {
  const headersList = await headers();
  const acceptHeader = headersList.get('accept');
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

  // Fetch the PARENT page (e.g., "catering") to get the layout
  const pageRes = await fetch(`${apiUrl}/api/store/pagedata/${slug}`, {
    headers: { 'Accept': acceptHeader || 'application/json', 'NEXT_PUBLIC_API_KEY': apiKey },
    next: { revalidate: 60 } 
  });

  if (!pageRes.ok) return null;
  const data = await pageRes.json();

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

// --- Metadata ---
export async function generateMetadata({ params }: { params: Promise<{ slug: string, categorySlug: string }> }) {
  const { slug, categorySlug } = await params;
  const data = await getPageData(slug);
  if (!data || !data.page) return { title: 'Not Found' };

  // SEO: "Kaas - Catering | Cuisine Clement"
  const catName = categorySlug.charAt(0).toUpperCase() + categorySlug.slice(1);
  return {
    title: `${catName} - ${data.page.meta.title}`,
    description: `Bekijk onze selectie ${catName}.`,
  };
}

// --- The Page ---
export default async function CategoryPage({ params }: { params: Promise<{ slug: string, categorySlug: string }> }) {
  const { slug, categorySlug } = await params;
  
  // 1. We ask the API for the "catering" page data
  const data = await getPageData(slug);

  if (!data) notFound();

  const { layout, theme, navigation, site } = data;
  if (!layout) return <div>No layout found.</div>;

  return (
    <>
      <DynamicStyles theme={theme} />
      <div className="min-h-screen" style={{ backgroundColor: 'var(--md-sys-color-background)', color: 'var(--md-sys-color-on-background)' }}>
        
        <Suspense fallback={null}>
          <OrderSuccessManager />
        </Suspense>

        <Header navigation={navigation} logo={site.logo} />
        
        {/* 
           👇 CRITICAL: We pass 'initialCategory' from the URL to the provider.
           The ProductGrid will see this and filter automatically.
        */}
        <FilterProvider brands={[]} categories={[]} tags={[]} initialCategory={categorySlug}>
          <main>
            {layout.map((section: LayoutSection, index: number) => (
              <Section key={index} {...section.props}>
                {section.children.map((block: Block, blockIndex: number) => (
                  <BlockRenderer key={blockIndex} block={block} />
                ))}
              </Section>
            ))}
          </main>
        </FilterProvider>

      </div>
    </>
  );
}