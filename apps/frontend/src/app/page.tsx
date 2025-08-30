import { headers } from 'next/headers';
import { Header } from '@/components/layout/header';
import { Section } from '@/components/layout/Section';
import { BlockRenderer } from '@/components/BlockRenderer';

// Define the types for the theme object
interface Palette {
  primary: string;
  onPrimary: string;
  secondary: string;
  onSecondary: string;
  accent: string;
  onAccent: string;
  tertiary: string;
  onTertiary: string;
  background: string;
  text: string;
}

interface Typography {
  fontFamily: string;
}

interface Theme {
  palette: Palette;
  typography: Typography;
}

// This component injects dynamic styles into the page
function DynamicStyles({ theme }: { theme: Theme }) {
  const { palette, typography } = theme;

  // Add a console log to inspect the theme object
  console.log('DynamicStyles: theme', theme);

  if (!palette) {
    console.error('DynamicStyles: palette is undefined', theme);
    return null; // Don't render style tag if palette is missing
  }

  const css = `
    :root {
      --primary: ${palette.primary};
      --on-primary: ${palette.onPrimary};
      --background: ${palette.background};
      --text: ${palette.text};
    }
  `;
  return <style>{css}</style>;
}

async function getPageData() {

  const acceptHeader = (await headers()).get('accept');

  // In a real app, you would get the host dynamically
  const res = await fetch('http://localhost:3000/api/pagedata/home', {
    headers: {
      'Accept': acceptHeader || 'image/webp,image/apng,*/*;q=0.8',
      'x-api-key': '2ZQVks4WZ7j0QjIT7VGa2b71f6RTSdzoMPFkryK09ispeMcO',
      'Host': 'localhost:3000'
    },
    next: { revalidate: 60 } // Revalidate every 60 seconds
  });

  if (!res.ok) {
    // This will activate the closest `error.js` Error Boundary
    throw new Error('Failed to fetch page data');
  }

  return res.json();
}

export async function generateMetadata() {
  try {
    const { page } = await getPageData();
    return {
      title: page.meta.title,
      description: page.meta.description,
      openGraph: {
        images: [
          {
            url: page.meta.ogImage.url,
            alt: page.meta.ogImage.alt,
          },
        ],
      },
    };
  } catch (error) {
    console.error('Failed to generate metadata:', error);
    return {
      title: 'Page',
      description: 'An error occurred while fetching page metadata.',
    };
  }
}

export default async function Page() {
  const { layout, theme, navigation, site } = await getPageData();

  if (!layout) return <div>No layout found.</div>;

  return (
    <>
      <DynamicStyles theme={theme} />
      <div className="min-h-screen" style={{ backgroundColor: 'var(--background)', color: 'var(--text)', fontFamily: 'var(--font-family)' }}>
        <Header navigation={navigation} logo={site.logo} />
        <main>
          {layout.map((section: any, index: number) => (
            <Section key={index} {...section.props}>
              {section.children.map((block: any, blockIndex: number) => (
                <BlockRenderer key={blockIndex} block={block} />
              ))}
            </Section>
          ))}
        </main>
        {/* A dynamic footer would be implemented similarly */}
      </div>
    </>
  );
}