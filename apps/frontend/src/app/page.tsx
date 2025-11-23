import { headers } from 'next/headers';
import { Header } from '@/components/layout/header';
import { Section } from '@/components/layout/Section';
import { BlockRenderer } from '@/components/BlockRenderer';
import { notFound } from 'next/navigation';
import { FilterProvider } from '@/providers/FilterProvider';

// --- Types ---
interface Palette {
  primary: string;
  onPrimary: string;
  background: string;
  onBackground: string;
}

interface Theme {
  palette: any; 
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
  const { palette, typography } = theme || {};
  if (!palette) return null;

  const fontFamily = typography?.fontFamily || 'Inter';
  let fontFamilyValue = 'var(--font-inter)';
  if (fontFamily && fontFamily.toLowerCase() !== 'inter') {
    fontFamilyValue = fontFamily;
  }

  const css = `
    :root {
      --primary: ${palette.primary};
      --on-primary: ${palette.onPrimary};
      --background: ${palette.background};
      --on-background: ${palette.onBackground};
      --font-family: ${fontFamilyValue};
    }
    body { font-family: ${fontFamilyValue}; }
  `;
  return <style>{css}</style>;
}

// --- Data Fetching ---
async function getPageData(slug: string) {
  const headersList = await headers();
  const acceptHeader = headersList.get('accept');
  const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000');
  
  const res = await fetch(`${apiUrl.origin}/api/store/page/${slug}`, {
    headers: {
      'Accept': acceptHeader || 'application/json',
      'NEXT_PUBLIC_API_KEY': process.env.NEXT_PUBLIC_API_KEY || '',
    },
    next: { revalidate: 60 } 
  });

  if (!res.ok) return null;
  return res.json();
}

// --- Next.js 15 Props Definition ---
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

// --- Main Page Component ---
export default async function Page({ params }: Props) {
  const { slug } = await params;
  const data = await getPageData(slug);

  if (!data) notFound();

  const { layout, theme, navigation, site } = data;

  if (!layout) return <div>No layout found.</div>;

  return (
    <>
      <DynamicStyles theme={theme} />
      <div className="min-h-screen" style={{ backgroundColor: 'var(--background)', color: 'var(--on-background)' }}>
        <Header navigation={navigation} logo={site.logo} />
        
        {/* 
          FIX: Pass empty arrays to satisfy TypeScript. 
          Since ProductFilterBlock fetches options client-side, these can be empty initially.
        */}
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