import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const ids = searchParams.get('ids')

  if (!ids) {
    return NextResponse.json({ error: 'Missing ids parameter' }, { status: 400 })
  }

  const payload = await getPayload({ config: configPromise })
  const idsArray = ids.split(',').map(Number)

  try {
    const products = await payload.find({
      collection: 'products',
      where: {
        id: {
          in: idsArray,
        },
      },
    })

    const normalizedProducts = products.docs.map(product => ({
      ...product,
      '@context': 'https://schema.org',
      '@type': 'Product',
      description: product.description, // Assuming description exists on the product
      offers: {
        '@type': 'Offer',
        price: product.productType?.[0]?.blockType === 'simple' ? product.productType[0].price : 0, // Safely access price
        priceCurrency: 'EUR',
        availability: 'https://schema.org/InStock',
      },
    }))

    return NextResponse.json(normalizedProducts)
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500 })
  }
}
