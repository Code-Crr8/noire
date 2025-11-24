import { Suspense } from 'react'; // <--- 1. Import Suspense
import { headers } from 'next/headers';
import { Header } from '@/components/layout/header';
import { Section } from '@/components/layout/Section';
import { BlockRenderer } from '@/components/BlockRenderer';
import { notFound } from 'next/navigation';
import { FilterProvider } from '@/providers/FilterProvider';

// --- Types ---
interface Palette {
  [key: string]: string; 
}

interface Typography {
  fontFamily: string;
}

interface Theme {
  palette: Palette;
  paletteDark?: Palette;
  typography: Typography;
}

interface Block {
  component: string;
  props: Record<string, unknown>;
}

interface LayoutSection {
  props: Record<string, unknown>;
  children: Block[];
}

// --- Default Theme ---
const DEFAULT_THEME: Theme = {
  palette: {
    primary: '#000000', onPrimary: '#FFFFFF',
    background: '#FFFFFF', onBackground: '#000000',
    surface: '#FFFFFF', onSurface: '#000000',
    outline: '#CCCCCC',
  },
  typography: { fontFamily: 'Inter' }
};

// --- Styles Component ---
function DynamicStyles({ theme }: { theme: Theme }) {
  const safeTheme = theme?.palette ? theme : DEFAULT_THEME;
  const { palette, paletteDark, typography } = safeTheme;

  const fontFamily = typography?.fontFamily || 'Inter';
  let fontFamilyValue = 'var(--font-inter)'; 
  
  if (fontFamily && fontFamily.toLowerCase() !== 'inter') {
    fontFamilyValue = fontFamily;
  }

  const toKebabCase = (str: string) => str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);

  const generateVars = (p: Palette) => {
    return Object.entries(p)
      .map(([key, value]) => `--${toKebabCase(key)}: ${value};`)
      .join('\n');
  };

  const css = `
    :root {
      ${generateVars(palette)}
      --font-family: ${fontFamilyValue};
    }
    ${paletteDark ? `.dark { ${generateVars(paletteDark)} }` : ''}
    body {
      font-family: ${fontFamilyValue};
      background-color: var(--background);
      color: var(--on-background);
    }
  `;
  
  return <style dangerouslySetInnerHTML={{ __html: css }} />;
}

// --- Data Fetching ---
async function getPageData(slug: string) {
  const headersList = await headers();
  const acceptHeader = headersList.get('accept');

  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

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
        data.theme = await themeRes.json();
      }
    } catch (e) {
      console.error('Error fetching theme, falling back to default:', e);
    }
  }

  return data;
}

// --- Metadata ---
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPageData(slug);
  
  if (!data || !data.page) return { title: 'Page Not Found' };

  return {
    title: data.page.meta.title,
    description: data.page.meta.description,
  };
}

// --- Main Page ---
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const data = await getPageData(slug);

  if (!data) notFound(); // Use Next.js notFound handler

  const { layout, theme, navigation, site } = data;
  if (!layout) return <div>No layout found.</div>;

  return (
    <>
      <DynamicStyles theme={theme} />
      <div className="min-h-screen" style={{ backgroundColor: 'var(--background)', color: 'var(--on-background)' }}>
        <Header navigation={navigation} logo={site.logo} />
        
        <FilterProvider brands={[]} categories={[]} tags={[]}>
          <main>
            {layout.map((section: LayoutSection, index: number) => (
              <Section key={index} {...section.props}>
                {section.children.map((block: Block, blockIndex: number) => (
                  
                  /* --- 2. WRAP BLOCKS IN SUSPENSE --- */
                  /* This fixes Error #460 by handling useSearchParams() gracefully */
                  <Suspense 
                    key={blockIndex} 
                    fallback={
                      <div className="w-full h-32 animate-pulse rounded-lg bg-gray-100/10 mb-4" />
                    }
                  >
                    <BlockRenderer block={block} />
                  </Suspense>
                  /* ---------------------------------- */

                ))}
              </Section>
            ))}
          </main>
        </FilterProvider>

      </div>
    </>
  );
}