import { headers } from 'next/headers'
import { CheckoutSummary } from '@/components/checkout/CheckoutSummary'

// --- THEME LOGIC (mirrors the product page's DynamicStyles) ---
interface ColorScheme { [key: string]: string }
interface Theme { lightScheme: ColorScheme; darkScheme: ColorScheme; typography: { fontFamily: string } }

const DEFAULT_THEME: Theme = {
  lightScheme: {
    primary: '#8F4C38',
    onPrimary: '#FFFFFF',
    background: '#FFF8F6',
    onBackground: '#231917',
    surface: '#FFF8F6',
    onSurface: '#231917',
    surfaceContainerLow: '#F9EDE9',
    outline: '#85736E',
    outlineVariant: '#D8C2BC',
    surfaceVariant: '#F5DED8',
    onSurfaceVariant: '#53433F',
    error: '#BA1A1A',
    onError: '#FFFFFF',
  },
  darkScheme: {},
  typography: { fontFamily: 'Inter' },
}

function DynamicStyles({ theme }: { theme: Theme }) {
  const safeTheme = theme?.lightScheme ? theme : DEFAULT_THEME
  const light = safeTheme.lightScheme || {}
  const dark = safeTheme.darkScheme || {}
  const rawFont = safeTheme.typography?.fontFamily || 'Inter'

  const isGeneric = ['sans-serif', 'serif', 'monospace', 'inherit'].includes(rawFont.toLowerCase())
  const isInter = rawFont.toLowerCase() === 'inter'

  let fontImport = null
  if (!isGeneric && !isInter) {
    const fontName = rawFont.replace(/\s+/g, '+')
    const googleFontUrl = `https://fonts.googleapis.com/css2?family=${fontName}:wght@400;500;700&display=swap`
    fontImport = <link rel="stylesheet" href={googleFontUrl} />
  }

  const toCssVar = (key: string, value: string) => {
    const kebab = key.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
    return `--md-sys-color-${kebab}: ${value};`
  }
  const generateCss = (scheme: ColorScheme) =>
    Object.entries(scheme).map(([key, value]) => toCssVar(key, value)).join('\n')

  const css = `
    :root { ${generateCss(light)} --font-family: '${rawFont}', sans-serif; }
    html.dark { ${generateCss(dark)} }
    body { font-family: var(--font-family); background-color: var(--md-sys-color-background); color: var(--md-sys-color-on-background); }
  `

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      {fontImport}
    </>
  )
}

// --- DATA FETCHING ---
async function getThemeData(): Promise<Theme> {
  await headers()
  const apiUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000'
  const apiKey = process.env.NEXT_PUBLIC_API_KEY || ''

  try {
    const res = await fetch(`${apiUrl}/api/store/theme`, {
      headers: {
        'Content-Type': 'application/json',
        NEXT_PUBLIC_API_KEY: apiKey,
      },
      next: { revalidate: 3600 },
    })

    if (res.ok) return await res.json()
    console.warn('Theme fetch failed:', res.status)
    return DEFAULT_THEME
  } catch (error) {
    console.error('Theme fetch error:', error)
    return DEFAULT_THEME
  }
}

export default async function CheckoutPage() {
  const theme = await getThemeData()

  return (
    <>
      <DynamicStyles theme={theme} />

      <div className="min-h-screen" style={{ backgroundColor: 'var(--md-sys-color-background)', color: 'var(--md-sys-color-on-background)' }}>
        <header
          className="border-b sticky top-0 z-10"
          style={{ backgroundColor: 'var(--md-sys-color-surface)', borderColor: 'var(--md-sys-color-outline-variant)' }}
        >
          <div className="container mx-auto px-4 h-16 flex items-center justify-center relative">
            <a href="/catering" className="absolute left-4 text-sm font-medium opacity-60 hover:opacity-100">
              ← Terug
            </a>
            <h1 className="text-xl font-bold tracking-wide">Cuisine Clément</h1>
          </div>
        </header>

        <main className="container mx-auto px-4 py-12 max-w-5xl">
          <h1 className="text-3xl font-bold mb-8">Afrekenen</h1>
          <CheckoutSummary />
        </main>
      </div>
    </>
  )
}