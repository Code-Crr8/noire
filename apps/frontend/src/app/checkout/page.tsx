import { headers } from 'next/headers';
import { CheckoutSummary } from '@/components/checkout/CheckoutSummary';
import Link from 'next/link';
// --- 1. SHARED TYPES & DEFAULT THEME ---
interface Palette {
  [key: string]: string;
}

interface Theme {
  palette: Palette;
  paletteDark?: Palette;
  typography: { fontFamily: string };
}

const DEFAULT_THEME: Theme = {
  palette: {
    primary: '#8F4C38', onPrimary: '#FFFFFF',
    background: '#FFF8F6', onBackground: '#231917',
    surface: '#FFF8F6', onSurface: '#231917',
    outline: '#85736E', surfaceVariant: '#F5DED8', onSurfaceVariant: '#53433F'
  },
  typography: { fontFamily: 'Inter' }
};

// --- 2. DYNAMIC STYLES COMPONENT ---
function DynamicStyles({ theme }: { theme: Theme }) {
  const safeTheme = theme?.palette ? theme : DEFAULT_THEME;
  const { palette, paletteDark, typography } = safeTheme;

  const fontFamily = typography?.fontFamily || 'Inter';
  let fontFamilyValue = 'var(--font-inter)';
  if (fontFamily && fontFamily.toLowerCase() !== 'inter') {
    fontFamilyValue = fontFamily;
  }

  const toKebabCase = (str: string) => str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`);
  const generateVars = (p: Palette) => Object.entries(p).map(([k, v]) => `--${toKebabCase(k)}: ${v};`).join('\n');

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

// --- 3. DATA FETCHING ---
async function getThemeData() {
  await headers(); // Opt into dynamic rendering
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

  try {
    const res = await fetch(`${apiUrl}/api/store/theme`, {
      headers: {
        'Content-Type': 'application/json',
        'NEXT_PUBLIC_API_KEY': apiKey
      },
      next: { revalidate: 3600 } // Cache for 1 hour
    });

    if (res.ok) return await res.json();
    console.warn("Theme fetch failed:", res.status);
    return DEFAULT_THEME;
  } catch (error) {
    console.error("Theme fetch error:", error);
    return DEFAULT_THEME;
  }
}

// --- 4. MAIN PAGE COMPONENT ---
export default async function CheckoutPage() {
  const theme = await getThemeData();

  return (
    <>
      {/* Inject Branding Colors */}
      <DynamicStyles theme={theme} />

      <div className="min-h-screen bg-[var(--background)] text-[var(--on-background)]">
        
        {/* Minimal Header */}
        <header className="border-b bg-[var(--surface)] sticky top-0 z-10" style={{ borderColor: 'var(--outline-variant)' }}>
          <div className="container mx-auto px-4 h-16 flex items-center justify-center relative">
            {/* Back Button */}
            <Link href="/catering" className="absolute left-4 text-sm font-medium opacity-60 hover:opacity-100">
  ← Terug
</Link>
            
            {/* Brand Title (Or Logo) */}
            <h1 className="text-xl font-bold tracking-wide">
              Cuisine Clément
            </h1>
          </div>
        </header>

        <main className="container mx-auto px-4 py-12 max-w-5xl">
          <h1 className="text-3xl font-bold mb-8">Afrekenen</h1>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 lg:gap-24">
            
            {/* LEFT: Customer Details Form */}
            <div className="space-y-8">
              
              {/* Contact Info */}
              <section className="space-y-4">
                <h2 className="text-lg font-semibold border-b pb-2" style={{ borderColor: 'var(--outline-variant)' }}>Contactgegevens</h2>
                <div className="grid grid-cols-2 gap-4">
                  <input type="text" placeholder="Voornaam" className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all" />
                  <input type="text" placeholder="Achternaam" className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all" />
                </div>
                <input type="email" placeholder="Emailadres" className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all" />
                <input type="tel" placeholder="Telefoonnummer" className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all" />
              </section>

              {/* Delivery Address */}
              <section className="space-y-4">
                <h2 className="text-lg font-semibold border-b pb-2" style={{ borderColor: 'var(--outline-variant)' }}>Leveradres</h2>
                <input type="text" placeholder="Straat en huisnummer" className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all" />
                <div className="grid grid-cols-3 gap-4">
                  <input type="text" placeholder="Postcode" className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all" />
                  <div className="col-span-2">
                    <input type="text" placeholder="Stad / Gemeente" className="p-3 rounded-lg border bg-transparent border-[var(--outline)] w-full focus:ring-2 focus:ring-[var(--primary)] outline-none transition-all" />
                  </div>
                </div>
              </section>

            </div>

            {/* RIGHT: Order Summary */}
            <div className="h-fit p-8 rounded-2xl border bg-[var(--surface)] shadow-sm sticky top-24" 
                 style={{ borderColor: 'var(--outline-variant)' }}>
              <h2 className="text-xl font-semibold mb-6">Bestellingsoverzicht</h2>
              
              {/* Client Component for Cart Logic */}
              <CheckoutSummary />
              
            </div>

          </div>
        </main>
      </div>
    </>
  );
}