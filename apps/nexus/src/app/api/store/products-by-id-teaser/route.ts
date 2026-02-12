import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
// import { Product } from 'payload-types'
import type { Product } from '../../../../payload-types'

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, NEXT_PUBLIC_API_KEY',
    },
  })
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const ids = searchParams.get('ids')
  const apiKey = req.headers.get('NEXT_PUBLIC_API_KEY')

  if (!ids) {
    return NextResponse.json({ error: 'Missing ids parameter' }, { status: 400, headers: { 'Access-Control-Allow-Origin': '*' } })
  }

  if (!apiKey) {
    return NextResponse.json({ error: 'Missing API key' }, { status: 401, headers: { 'Access-Control-Allow-Origin': '*' } })
  }

  const payload = await getPayload({ config: configPromise })
  const idsArray = ids.split(',').map(Number)

  try {
    const companies = await payload.find({
      collection: 'companies',
      where: {
        apiKey: {
          equals: apiKey,
        },
      },
      limit: 1,
    })

    if (companies.docs.length === 0) {
      return NextResponse.json({ error: 'Invalid API key' }, { status: 401, headers: { 'Access-Control-Allow-Origin': '*' } })
    }

    const company = companies.docs[0]

    const products = await payload.find({
      collection: 'products',
      where: {
        id: {
          in: idsArray,
        },
        company: {
          equals: company.id,
        },
      },
    })

    const normalizedProducts = products.docs.map((product: Product) => {
      const firstMedia = Array.isArray(product.media) ? product.media[0] : product.media;

      // Safely access deeply nested properties
      const thumbnailUrl =
        typeof firstMedia === 'object' && firstMedia !== null && 'sizes' in firstMedia
          ? firstMedia.sizes?.thumbnail_avif?.url
          : null

      const price =
        product.productType?.[0]?.blockType === 'simple' ? product.productType[0].price : 0

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        thumbnail_avif: thumbnailUrl,
        categories: product.categories,
        price: price,
        availability: 'https://schema.org/InStock',
      }
    })

    return NextResponse.json(normalizedProducts, { headers: { 'Access-Control-Allow-Origin': '*' } })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'An error occurred' }, { status: 500, headers: { 'Access-Control-Allow-Origin': '*' } })
  }
}
