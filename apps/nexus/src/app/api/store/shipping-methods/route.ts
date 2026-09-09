import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

const SENDCLOUD_API_BASE = 'https://panel.sendcloud.sc/api/v2'

const defaultAddress = {
  name: 'Cuisine Clément',
  street1: 'Kade 1',
  city: 'Brussel',
  zip: '1000',
  country: 'BE',
}

function normalizeCountryCode(country: string): string {
  const c = country.trim().toLowerCase()
  if (['belgië', 'belgique', 'belgium', 'be'].includes(c)) return 'BE'
  if (['nederland', 'netherlands', 'nl'].includes(c)) return 'NL'
  if (['germany', 'deutschland', 'de'].includes(c)) return 'DE'
  if (['france', 'fr'].includes(c)) return 'FR'
  if (['luxemburg', 'luxembourg', 'lu'].includes(c)) return 'LU'
  if (['united kingdom', 'uk', 'gb'].includes(c)) return 'GB'
  if (['united states', 'usa', 'us'].includes(c)) return 'US'
  return country.toUpperCase()
}

function getSendcloudHeaders(pub?: string | null, sec?: string | null): Record<string, string> | null {

  console.log('[Sendcloud] Checking credentials...')
  console.log('[Sendcloud] SENDCLOUD_PUBLIC_KEY:', pub ? `${pub.substring(0, 8)}...` : 'NOT SET')
  console.log('[Sendcloud] SENDCLOUD_SECRET_KEY:', sec ? `${sec.substring(0, 8)}...` : 'NOT SET')

  if (!pub || !sec) return null

  const auth = Buffer.from(`${pub}:${sec}`).toString('base64')
  return {
    Authorization: `Basic ${auth}`,
    'Content-Type': 'application/json',
  }
}

async function getSendcloudRates(addressTo: any, company: { sendcloudPublicKey?: string | null; sendcloudSecretKey?: string | null }) {
  console.log('--- [1/4] Starting getSendcloudRates ---')

  const headers = getSendcloudHeaders(company.sendcloudPublicKey, company.sendcloudSecretKey)
  if (!headers) {
    console.error('--- [ERROR] Missing Sendcloud API Keys! Check .env.local ---')
    return null
  }

  const country = normalizeCountryCode(addressTo?.country || 'BE')

  try {
    // Step 1: Fetch all shipping methods
    console.log(`--- [2/4] Fetching shipping methods from Sendcloud (to: ${country}) ---`)
    const methodsRes = await fetch(`${SENDCLOUD_API_BASE}/shipping_methods`, { headers })

    if (!methodsRes.ok) {
      const err = await methodsRes.text()
      console.error('--- [ERROR] Sendcloud rejected method fetch:', methodsRes.status, err)
      return null
    }

    const data = await methodsRes.json()
    const allMethods = data.shipping_methods ?? []
    console.log(`--- [3/4] Successfully fetched methods. Count: ${allMethods.length} ---`)

    if (allMethods.length === 0) {
      console.log('--- [INFO] No shipping methods returned by Sendcloud ---')
      return null
    }

    // Step 2: Filter and group methods for a clean webshop experience
    console.log('--- [4/4] Filtering methods for webshop display ---')

    const EXCLUDED_KEYWORDS = ['b2b', 'letter', 'signature', '2nd attempt', 'retour', 'return']

    type MethodType = 'home' | 'pickup'

    interface ParsedMethod {
      id: string
      rawName: string
      name: string
      price: number
      currency: string
      carrier: string
      type: MethodType
      estimatedDelivery?: string
    }

    const parsed: ParsedMethod[] = []

    for (const method of allMethods) {
      const rawName = (method.name || '').toLowerCase()
      const isUnstampedLetter = rawName.includes('unstamped letter')

      // Keep unstamped letter for testing, but skip other noisy variants.
      if (!isUnstampedLetter && EXCLUDED_KEYWORDS.some((kw) => rawName.includes(kw))) continue

      // Check if this method serves the destination country
      const countryEntry = method.countries?.find(
        (c: any) => c.iso_2 === country
      )
      if (!countryEntry) continue

      const price = Number(countryEntry.price ?? 0)
      if (price < 0 || (!isUnstampedLetter && price === 0)) continue

      // Determine delivery type
      const isPickup = rawName.includes('@bpack') || rawName.includes('shop') || rawName.includes('pickup') || rawName.includes('point')
      const type: MethodType = isPickup ? 'pickup' : 'home'

      // Friendly display name
      const carrierName = (method.carrier || 'Shipping').charAt(0).toUpperCase() + (method.carrier || 'shipping').slice(1)

      parsed.push({
        id: String(method.id),
        rawName: method.name,
        name: method.name,
        price,
        currency: 'EUR',
        carrier: carrierName,
        type,
        estimatedDelivery: method.delivery_time || undefined,
      })
    }

    // Group by type, pick cheapest per type
    const byType = new Map<MethodType, ParsedMethod[]>()
    for (const m of parsed) {
      if (m.rawName.toLowerCase().includes('unstamped letter')) continue

      const arr = byType.get(m.type) || []
      arr.push(m)
      byType.set(m.type, arr)
    }

    const finalMethods: any[] = []

    const letter = parsed.find((m) => m.rawName.toLowerCase().includes('unstamped letter'))
    if (letter) {
      finalMethods.push({
        id: letter.id,
        name: 'Store pick-up',
        price: letter.price,
        currency: letter.currency,
        carrier: letter.carrier,
        estimatedDelivery: letter.estimatedDelivery || '1-3 werkdagen',
      })
    }

    const homeOptions = byType.get('home') || []
    if (homeOptions.length > 0) {
      homeOptions.sort((a, b) => a.price - b.price)
      const cheapest = homeOptions[0]
      finalMethods.push({
        id: cheapest.id,
        name: `Thuislevering (${cheapest.carrier})`,
        price: cheapest.price,
        currency: cheapest.currency,
        carrier: cheapest.carrier,
        estimatedDelivery: cheapest.estimatedDelivery || '1-3 werkdagen',
      })

      const saturday = parsed.find((m) => m.rawName.toLowerCase().includes('saturday'))
      if (saturday) {
        finalMethods.push({
          id: saturday.id,
          name: `Zaterdaglevering (${saturday.carrier})`,
          price: saturday.price,
          currency: saturday.currency,
          carrier: saturday.carrier,
          estimatedDelivery: 'Zaterdag',
        })
      }
    }

    const pickupOptions = byType.get('pickup') || []
    if (pickupOptions.length > 0) {
      pickupOptions.sort((a, b) => a.price - b.price)
      const cheapest = pickupOptions[0]
      finalMethods.push({
        id: cheapest.id,
        name: `Afhaalpunt (${cheapest.carrier})`,
        price: cheapest.price,
        currency: cheapest.currency,
        carrier: cheapest.carrier,
        estimatedDelivery: cheapest.estimatedDelivery || '1-3 werkdagen',
      })
    }

    finalMethods.forEach((m) =>
      console.log(`  ✓ ${m.name} — €${m.price.toFixed(2)} (${m.estimatedDelivery})`)
    )
    console.log(`--- [SUCCESS] ${finalMethods.length} webshop methods for ${country} ---`)
    return finalMethods.length > 0 ? finalMethods : null

  } catch (error) {
    console.error('--- [CRITICAL] Fatal error in getSendcloudRates:', error)
    return null
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders })
}

// GET: Fetch default shipping methods (BE → BE)
async function getCompany(payload: Awaited<ReturnType<typeof getPayload>>, request: NextRequest) {
  const origin = request.headers.get('origin')
  const domain = origin ? new URL(origin).host : null
  if (!domain) return null
  const result = await payload.find({
    collection: 'companies',
    where: { domain: { equals: domain } },
    limit: 1,
    overrideAccess: true,
  })
  return result.docs[0] ?? null
}

export async function GET(request: NextRequest) {
  const payload = await getPayload({ config: configPromise })

  try {
    const company = await getCompany(payload, request)
    if (!company) return NextResponse.json({ error: 'Company not found for request origin.' }, { status: 404, headers: corsHeaders })
    const rates = await getSendcloudRates({ country: defaultAddress.country }, company)

    if (rates && rates.length > 0) {
      return NextResponse.json({ methods: rates }, { status: 200, headers: corsHeaders })
    }

    // Fallback to database shipping methods
    console.log('[Shipping] Sendcloud unavailable, falling back to database methods')
    const result = await payload.find({
      collection: 'shippingMethods',
      limit: 50,
      depth: 0,
      overrideAccess: true,
    })

    const methods = result.docs.map((method: any) => ({
      id: String(method.id),
      name: method.name,
      price: Number(method.price || 0),
      estimatedDelivery: method.estimatedDelivery,
      isDefault: Boolean(method.isDefault),
    }))

    return NextResponse.json({ methods }, { status: 200, headers: corsHeaders })
  } catch (error) {
    console.error('Shipping methods fetch failed:', error)
    return NextResponse.json(
      { error: 'Unable to fetch shipping methods.' },
      { status: 500, headers: corsHeaders }
    )
  }
}

// POST: Calculate rates for a specific delivery address
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    console.log('--- [POST] Body received ---', JSON.stringify(body))

    const addressTo = body.addressTo

    if (!addressTo || !addressTo.street || !addressTo.postalCode || !addressTo.city || !addressTo.country) {
      return NextResponse.json(
        { error: 'Missing delivery address. Provide street, postalCode, city, and country.' },
        { status: 400, headers: corsHeaders }
      )
    }

    const payload = await getPayload({ config: configPromise })
    const company = await getCompany(payload, req)
    if (!company) return NextResponse.json({ error: 'Company not found for request origin.' }, { status: 404, headers: corsHeaders })
    const rates = await getSendcloudRates(addressTo, company)

    if (rates && rates.length > 0) {
      return NextResponse.json({ methods: rates }, { status: 200, headers: corsHeaders })
    }

    // Fallback to GET (database methods)
    return GET(req)
  } catch (error) {
    console.error('Shipping rate calculation failed:', error)
    return NextResponse.json(
      { error: 'Shipping rate calculation failed.' },
      { status: 500, headers: corsHeaders }
    )
  }
}
