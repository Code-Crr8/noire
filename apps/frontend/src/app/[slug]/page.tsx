import { headers } from 'next/headers';
import { Header } from '@/components/layout/header';
import { Section } from '@/components/layout/Section';
import { BlockRenderer } from '@/components/BlockRenderer';

// Define the types for the theme object
interface Palette {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  background: string;
  onBackground: string;
  surface: string;
  onSurface: string;
  surfaceVariant: string;
  onSurfaceVariant: string;
  outline: string;
  outlineVariant: string;
  shadow: string;
  scrim: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
  primaryDark: string;
  onPrimaryDark: string;
  primaryContainerDark: string;
  onPrimaryContainerDark: string;
  secondaryDark: string;
  onSecondaryDark: string;
  secondaryContainerDark: string;
  onSecondaryContainerDark: string;
  tertiaryDark: string;
  onTertiaryDark: string;
  tertiaryContainerDark: string;
  onTertiaryContainerDark: string;
  errorDark: string;
  onErrorDark: string;
  errorContainerDark: string;
  onErrorContainerDark: string;
  backgroundDark: string;
  onBackgroundDark: string;
  surfaceDark: string;
  onSurfaceDark: string;
  surfaceVariantDark: string;
  onSurfaceVariantDark: string;
  outlineDark: string;
  outlineVariantDark: string;
  shadowDark: string;
  scrimDark: string;
  inverseSurfaceDark: string;
  inverseOnSurfaceDark: string;
  inversePrimaryDark: string;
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
  const { palette, typography } = theme || {};

  console.log('DynamicStyles: theme', theme);

  if (!palette) {
    console.error('DynamicStyles: palette is undefined', theme);
    return null;
  }

  // Handle font family from backend
  const fontFamily = typography?.fontFamily || 'Inter';
  let fontFamilyValue = 'var(--font-inter)'; // Default to Inter variable
  
  // If a different font is specified, use it directly
  if (fontFamily && fontFamily.toLowerCase() !== 'inter') {
    fontFamilyValue = fontFamily;
  }

  const css = `
    :root {
      --primary: ${palette.primary};
      --on-primary: ${palette.onPrimary};
      --primary-container: ${palette.primaryContainer};
      --on-primary-container: ${palette.onPrimaryContainer};
      --secondary: ${palette.secondary};
      --on-secondary: ${palette.onSecondary};
      --secondary-container: ${palette.secondaryContainer};
      --on-secondary-container: ${palette.onSecondaryContainer};
      --tertiary: ${palette.tertiary};
      --on-tertiary: ${palette.onTertiary};
      --tertiary-container: ${palette.tertiaryContainer};
      --on-tertiary-container: ${palette.onTertiaryContainer};
      --error: ${palette.error};
      --on-error: ${palette.onError};
      --error-container: ${palette.errorContainer};
      --on-error-container: ${palette.onErrorContainer};
      --background: ${palette.background};
      --on-background: ${palette.onBackground};
      --surface: ${palette.surface};
      --on-surface: ${palette.onSurface};
      --surface-variant: ${palette.surfaceVariant};
      --on-surface-variant: ${palette.onSurfaceVariant};
      --outline: ${palette.outline};
      --outline-variant: ${palette.outlineVariant};
      --shadow: ${palette.shadow};
      --scrim: ${palette.scrim};
      --inverse-surface: ${palette.inverseSurface};
      --inverse-on-surface: ${palette.inverseOnSurface};
      --inverse-primary: ${palette.inversePrimary};
      --font-family: ${fontFamilyValue}; /* Set the font family */
    }

    .dark {
      --primary: ${palette.primaryDark};
      --on-primary: ${palette.onPrimaryDark};
      --primary-container: ${palette.primaryContainerDark};
      --on-primary-container: ${palette.onPrimaryContainerDark};
      --secondary: ${palette.secondaryDark};
      --on-secondary: ${palette.onSecondaryDark};
      --secondary-container: ${palette.secondaryContainerDark};
      --on-secondary-container: ${palette.onSecondaryContainerDark};
      --tertiary: ${palette.tertiaryDark};
      --on-tertiary: ${palette.onTertiaryDark};
      --tertiary-container: ${palette.tertiaryContainerDark};
      --on-tertiary-container: ${palette.onTertiaryContainerDark};
      --error: ${palette.errorDark};
      --on-error: ${palette.onErrorDark};
      --error-container: ${palette.errorContainerDark};
      --on-error-container: ${palette.onErrorContainerDark};
      --background: ${palette.backgroundDark};
      --on-background: ${palette.onBackgroundDark};
      --surface: ${palette.surfaceDark};
      --on-surface: ${palette.onSurfaceDark};
      --surface-variant: ${palette.surfaceVariantDark};
      --on-surface-variant: ${palette.onSurfaceVariantDark};
      --outline: ${palette.outlineDark};
      --outline-variant: ${palette.outlineVariantDark};
      --shadow: ${palette.shadowDark};
      --scrim: ${palette.scrimDark};
      --inverse-surface: ${palette.inverseSurfaceDark};
      --inverse-on-surface: ${palette.inverseOnSurfaceDark};
      --inverse-primary: ${palette.inversePrimaryDark};
    }

    /* Apply font to body and common elements */
    body {
      font-family: ${fontFamilyValue};
    }
    
    /* Ensure all text elements inherit the font */
    * {
      font-family: inherit;
    }
  `;
  
  return <style>{css}</style>;
}

async function getPageData(slug: string) {

  const acceptHeader = (await headers()).get('accept');

  const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || '');
  const res = await fetch(`${apiUrl.origin}/api/pagedata/${slug}`, {
    headers: {
      'Accept': acceptHeader || 'image/webp,image/apng,*/*;q=0.8',
      'NEXT_PUBLIC_API_KEY': process.env.NEXT_PUBLIC_API_KEY || '',
      'Host': apiUrl.host
    },
    next: { revalidate: 60 } // Revalidate every 60 seconds
  });

  if (!res.ok) {
    // This will activate the closest `error.js` Error Boundary
    throw new Error('Failed to fetch page data');
  }

  return res.json();
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    // Ensure slug is defined before proceeding
    if (!slug) {
      console.warn('generateMetadata: params.slug is undefined. Returning default metadata.');
      return {
        title: 'Page Not Found',
        description: 'The requested page could not be found.',
      };
    }

    const { page } = await getPageData(slug);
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

interface Block {
  component: string;
  props: Record<string, unknown>;
}

interface LayoutSection {
  props: Record<string, unknown>;
  children: Block[];
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!slug) {
    return <div>Page Not Found</div>;
  }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { layout, theme, navigation, site }: { layout: LayoutSection[]; theme: Theme; navigation: any; site: any } = await getPageData(slug);

  if (!layout) return <div>No layout found.</div>;

  return (
    <>
      <DynamicStyles theme={theme} />
      <div className="min-h-screen" style={{ backgroundColor: 'var(--background)', color: 'var(--text)' }}>
        <Header navigation={navigation} logo={site.logo} />
        <main>
          {layout.map((section, index) => (
            <Section key={index} {...section.props}>
              {section.children.map((block, blockIndex) => (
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
