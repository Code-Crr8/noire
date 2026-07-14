import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

const shippoHeaders = (token: string) => ({
  Authorization: `ShippoToken ${token}`,
  'Content-Type': 'application/json',
})

const defaultAddressFrom = {
  name: process.env.SHIPPO_FROM_NAME || 'Cuisine Clément',
  street1: process.env.SHIPPO_FROM_STREET || 'Kade 1',
  city: process.env.SHIPPO_FROM_CITY || 'Brussel',
  state: process.env.SHIPPO_FROM_STATE || 'Brussel',
  zip: process.env.SHIPPO_FROM_POSTAL_CODE || '1000',
  country: process.env.SHIPPO_FROM_COUNTRY || 'BE',
  email: process.env.SHIPPO_FROM_EMAIL || 'info@cuisineclement.local',
  phone: process.env.SHIPPO_FROM_PHONE || '+3212345678',
}

const defaultParcel = {
  length: Number(process.env.SHIPPO_PARCEL_LENGTH || 20),
  width: Number(process.env.SHIPPO_PARCEL_WIDTH || 20),
  height: Number(process.env.SHIPPO_PARCEL_HEIGHT || 10),
  distance_unit: 'cm',
  weight: Number(process.env.SHIPPO_PARCEL_WEIGHT || 1),
  mass_unit: 'kg',
}

function normaliseShippingMethod(method: any) {
  return {
    id: String(
      method.id ??
        method.object_id ??
        method.name ??
        `${method.provider ?? 'rate'}_${method.servicelevel_name ?? method.servicelevel?.name ?? 'shipping'}`
    ),
    name: String(
      method.name ?? ([method.provider, method.servicelevel_name ?? method.servicelevel?.name]
        .filter(Boolean)
        .join(' ')) ?? 'Shipping Method'
    ),
    price: Number(method.price ?? method.amount ?? 0),
    currency: String(method.currency ?? 'EUR'),
    estimatedDelivery: method.estimated_days ? `~${method.estimated_days} dagen` : method.estimatedDelivery ?? undefined,
    carrier: method.provider,
    serviceLevel: method.servicelevel_name ?? method.servicelevel?.name ?? undefined,
    raw: method,
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders })
}

export async function GET() {
  const payload = await getPayload({ config: configPromise })

  try {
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
    return NextResponse.json({ error: 'Unable to fetch shipping methods.' }, { status: 500, headers: corsHeaders })
  }
}

export async function POST(req: NextRequest) {
  const payload = await getPayload({ config: configPromise })

  try {
    const body = await req.json()
    const shippoToken = process.env.SHIPPO_API_TOKEN

    if (!shippoToken) {
      return GET()
    }

    const addressTo = body.addressTo
    if (!addressTo || !addressTo.street || !addressTo.postalCode || !addressTo.city || !addressTo.country) {
      return NextResponse.json(
        { error: 'Missing delivery address. Provide street, postalCode, city, and country.' },
        { status: 400, headers: corsHeaders }
      )
    }

    const response = await fetch('https://api.goshippo.com/shipments/', {
      method: 'POST',
      headers: shippoHeaders(shippoToken),
      body: JSON.stringify({
        async: false,
        address_from: defaultAddressFrom,
        address_to: {
          name: body.addressTo.name || 'Klant',
          street1: body.addressTo.street,
          city: body.addressTo.city,
          state: body.addressTo.state || '',
          zip: body.addressTo.postalCode,
          country: body.addressTo.country,
          email: body.addressTo.email || 'customer@example.com',
          phone: body.addressTo.phone || '+32000000000',
        },
        parcels: [defaultParcel],
      }),
    })

    if (!response.ok) {
      const errorBody = await response.text()
      console.error('Shippo shipping rate fetch failed:', response.status, errorBody)
      return GET()
    }

    const shipment = await response.json()
    const rates = Array.isArray(shipment.rates) ? shipment.rates.map(normaliseShippingMethod) : []

    if (rates.length > 0) {
      return NextResponse.json({ methods: rates }, { status: 200, headers: corsHeaders })
    }

    return GET()
  } catch (error) {
    console.error('Shipping rate calculation failed:', error)
    return NextResponse.json({ error: 'Shipping rate calculation failed.' }, { status: 500, headers: corsHeaders })
  }
}
