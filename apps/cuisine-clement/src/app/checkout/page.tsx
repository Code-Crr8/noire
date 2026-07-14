import { headers } from 'next/headers'
import { CheckoutSummary } from '@/components/checkout/CheckoutSummary'

interface Palette {
  [key: string]: string
}

interface Theme {
  palette: Palette
  paletteDark?: Palette
  typography: { fontFamily: string }
}

const DEFAULT_THEME: Theme = {
  palette: {
    primary: '#8F4C38',
    onPrimary: '#FFFFFF',
    background: '#FFF8F6',
    onBackground: '#231917',
    surface: '#FFF8F6',
    onSurface: '#231917',
    outline: '#85736E',
    surfaceVariant: '#F5DED8',
    onSurfaceVariant: '#53433F',
  },
  typography: { fontFamily: 'Inter' },
}

function DynamicStyles({ theme }: { theme: Theme }) {
  const safeTheme = theme?.palette ? theme : DEFAULT_THEME
  const { palette, paletteDark, typography } = safeTheme

  const fontFamily = typography?.fontFamily || 'Inter'
  let fontFamilyValue = 'var(--font-inter)'
  if (fontFamily && fontFamily.toLowerCase() !== 'inter') {
    fontFamilyValue = fontFamily
  }

  const toKebabCase = (str: string) => str.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
  const generateVars = (p: Palette) =>
    Object.entries(p)
      .map(([k, v]) => `--${toKebabCase(k)}: ${v};`)
      .join('\n')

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
  `

  return <style dangerouslySetInnerHTML={{ __html: css }} />
}

async function getThemeData() {
  await headers()
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000'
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

      <div className="min-h-screen bg-[var(--background)] text-[var(--on-background)]">
        <header className="border-b bg-[var(--surface)] sticky top-0 z-10" style={{ borderColor: 'var(--outline-variant)' }}>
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
