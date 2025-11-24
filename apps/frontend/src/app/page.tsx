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

interface Theme {
  palette: Palette; 
  paletteDark?: Palette;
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

// --- Styles Component ---
function DynamicStyles({ theme }: { theme: Theme }) {
  // Debug Log
  if (!theme) {
    console.error("DynamicStyles Error: 'theme' prop is null or undefined");
    return null;
  }
  if (!theme.palette) {
    console.error("DynamicStyles Error: 'theme.palette' is missing. Received:", theme);
    return null;
  }

  const { palette, typography } = theme;
  const fontFamily = typography?.fontFamily || 'Inter, sans-serif';
  
  let fontFamilyValue = 'var(--font-inter)';
  if (fontFamily && !fontFamily.toLowerCase().includes('inter')) {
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
  
  // 1. Force Backend URL (Port 3000) for Server-Side Fetches
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

  console.log(`[DEBUG] Fetching Page: ${slug} from ${apiUrl}`);

  // -------------------------
  // 1. Fetch MAIN PAGE DATA
  // -------------------------
  const pageRes = await fetch(`${apiUrl}/api/store/page/${slug}`, {
    headers: {
      'Accept': acceptHeader || 'application/json',
      'NEXT_PUBLIC_API_KEY': apiKey,
    },
    next: { revalidate: 60 } 
  });

  if (!pageRes.ok) {
    console.error(`[DEBUG] Page Fetch Failed: ${pageRes.status}`);
    return null;
  }
  
  const pageData = await pageRes.json();
  console.log(`[DEBUG] Page Data Loaded. ThemeURL: ${pageData.themeUrl}`);

  // -------------------------
  // 2. Fetch THEME DATA
  // -------------------------
  let themeData = null;

  // Construct absolute URL
  let themeUrl = pageData.themeUrl || '/api/store/theme';
  if (themeUrl.startsWith('/')) {
    themeUrl = `${apiUrl}${themeUrl}`;
  }

  console.log(`[DEBUG] Fetching Theme from: ${themeUrl}`);

  try {
    const themeRes = await fetch(themeUrl, {
      headers: {
        'Accept': 'application/json',
        'NEXT_PUBLIC_API_KEY': apiKey, // Try removing this if it still fails 403
      },
      next: { revalidate: 3600 }
    });

    if (themeRes.ok) {
      themeData = await themeRes.json();
      console.log(`[DEBUG] Theme Data Success. Palette keys: ${Object.keys(themeData?.palette || {}).length}`);
    } else {
      console.error(`[DEBUG] Theme Fetch Failed: Status ${themeRes.status}`);
      const text = await themeRes.text();
      console.error(`[DEBUG] Theme Error Body:`, text);
    }
  } catch (error) {
    console.error(`[DEBUG] Theme Fetch Network Error:`, error);
  }

  // -------------------------
  // 3. Return Combined Data
  // -------------------------
  return { 
    ...pageData, 
    theme: themeData // If this is null, DynamicStyles will log an error
  };
}

// --- Next.js 15 Props ---
type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}

// --- Metadata ---
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const data = await getPageData(slug);
  if (!data || !data.page) return { title: 'Page Not Found' };

  return {
    title: data.page.meta.title,
    description: data.page.meta.description,
  };
}

// --- Main Page ---
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const data = await getPageData(slug);

  if (!data) notFound();

  // Destructure Theme specifically to ensure it exists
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