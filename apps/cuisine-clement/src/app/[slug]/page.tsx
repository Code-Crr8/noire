import { headers } from 'next/headers';
import { Header } from '@/components/layout/header';
import { Section } from '@/components/layout/Section';
import { BlockRenderer } from '@/components/BlockRenderer';
import { FilterProvider } from '@/providers/FilterProvider';
import { Suspense, cache } from 'react'; 
import { OrderSuccessManager } from '@/components/layout/OrderSuccessManager';

// --- 1. UPDATED INTERFACES (Match new API) ---
interface ColorScheme {
  [key: string]: string; 
}

interface Theme {
  lightScheme: ColorScheme; // Was 'palette'
  darkScheme: ColorScheme;  // Was 'paletteDark'
  typography: { fontFamily: string };
}

interface Block {
  component: string;
  props: Record<string, unknown>;
}

interface LayoutSection {
  props: Record<string, unknown>;
  children: Block[];
}

// --- 2. UPDATED STYLE GENERATOR (Material 3 Logic) ---
function DynamicStyles({ theme }: { theme: Theme }) {
  const light = theme?.lightScheme || {};
  const dark = theme?.darkScheme || {};
  
  // 1. Get the Font Name (e.g. "Roboto", "Inter", or "sans-serif")
  const rawFont = theme?.typography?.fontFamily || 'Inter';
  
  // 2. Logic to load Google Font
  // We ignore generic names because browsers have them built-in.
  const isGeneric = ['sans-serif', 'serif', 'monospace', 'inherit'].includes(rawFont.toLowerCase());
  const isInter = rawFont.toLowerCase() === 'inter'; // Inter is already loaded by Next.js locally
  
  let fontImport = null;

  if (!isGeneric && !isInter) {
    // Construct Google Fonts URL
    // Replace spaces with + (e.g. "Open Sans" -> "Open+Sans")
    const fontName = rawFont.replace(/\s+/g, '+');
    const googleFontUrl = `https://fonts.googleapis.com/css2?family=${fontName}:wght@400;500;700&display=swap`;
    
    fontImport = (
      <link rel="stylesheet" href={googleFontUrl} />
    );
  }

  // 3. Generate CSS Variables
  const toCssVar = (key: string, value: string) => {
    const kebab = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    return `--md-sys-color-${kebab}: ${value};`;
  };

  const generateCss = (scheme: ColorScheme) => {
    return Object.entries(scheme)
      .map(([key, value]) => toCssVar(key, value))
      .join('\n');
  };

  const css = `
    :root {
      ${generateCss(light)}
      --font-family: '${rawFont}', sans-serif; /* Set the variable */
    }
       html.dark {
      ${generateCss(dark)}
    }
    @media (prefers-color-scheme: dark) {
      :root {
        ${generateCss(dark)}
      }
    }
    body {
      /* Apply the variable */
      font-family: var(--font-family);
      background-color: var(--md-sys-color-background);
      color: var(--md-sys-color-on-background);
    }
  `;
  
  return (
    <>
      {/* Inject the Font Loader */}
      {fontImport}
      {/* Inject the CSS Variables */}
      <style dangerouslySetInnerHTML={{ __html: css }} />
    </>
  );
}

// --- Data Fetching (Logic remains mostly the same) ---
const getPageData = cache(async (slug: string) => {
  const headersList = await headers();
  const acceptHeader = headersList.get('accept');
  const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';
  console.log('Using API URL:', apiUrl);

  const pageRes = await fetch(`${apiUrl}/api/store/pagedata/${slug}`, {
    headers: {
      'Accept': acceptHeader || 'application/json',
      'NEXT_PUBLIC_API_KEY': apiKey,
    },
    next: { revalidate: 60 } 
  });

  if (!pageRes.ok) return null;

  const data = await pageRes.json();

  if (!data.theme && data.themeUrl) {
    let themeUrl = data.themeUrl;
    console.log('Original themeUrl:', themeUrl);
    if (themeUrl.startsWith('/')) {
      themeUrl = `${apiUrl}${themeUrl}`;
    }
    console.log('Fetching theme from:', themeUrl);
    try {
      const themeRes = await fetch(themeUrl, {
        headers: {
          'Accept': 'application/json',
          'NEXT_PUBLIC_API_KEY': apiKey,
        },
        next: { revalidate: 3600 }
      });
      console.log('Theme fetch response status:', themeRes.status);
      if (themeRes.ok) {
        data.theme = await themeRes.json();
        console.log('Theme data loaded:', data.theme);
      } else {
        console.error('Failed to fetch theme, response not ok.');
      }
    } catch (e) {
      console.error('Error fetching theme:', e);
    }
  } else {
    console.log('Theme data was included in initial page load, or no themeUrl was provided.');
    console.log('Initial theme data:', data.theme);
  }

  return data;
})

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPageData(slug);
  
  if (!data || !data.page) return { title: 'Page Not Found' };

  return {
    title: data.page.meta.title,
    description: data.page.meta.description,
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPageData(slug);

  if (!data) return <div>Page Not Found (API Error)</div>;

  const { layout, theme, navigation, site } = data;
  if (!layout) return <div>No layout found.</div>;

  return (
    <>
      <DynamicStyles theme={theme} />
      {/* 
         👇 UPDATE: Use the new variable names for the main container too 
         This ensures the whole page background is correct
      */}
      <div className="min-h-screen" style={{ backgroundColor: 'var(--md-sys-color-background)', color: 'var(--md-sys-color-on-background)' }}>
        
        <Suspense fallback={null}>
          <OrderSuccessManager />
        </Suspense>

        <Header navigation={navigation} logo={site.logo} />
        
        <FilterProvider brands={[]} categories={[]} tags={[]}>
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