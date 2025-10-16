import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
// import { Product } from 'payload-types'
import type { Product } from '../../../payload-types'

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, x-api-key',
    },
  })
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const ids = searchParams.get('ids')

  if (!ids) {
    return NextResponse.json({ error: 'Missing ids parameter' }, { status: 400, headers: { 'Access-Control-Allow-Origin': '*' } })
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
