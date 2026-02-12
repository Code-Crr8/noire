import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import type { Category, Media } from '../../../../payload-types'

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
    return NextResponse.json(
      { error: 'Missing ids parameter' },
      { status: 400, headers: { 'Access-Control-Allow-Origin': '*' } },
    )
  }

  if (!apiKey) {
    return NextResponse.json(
      { error: 'Missing API key' },
      { status: 401, headers: { 'Access-Control-Allow-Origin': '*' } },
    )
  }

  const payload = await getPayload({ config: configPromise })
  const idsArray = ids.split(',').map(Number)

  try {
    // API key validation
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
      return NextResponse.json(
        { error: 'Invalid API key' },
        { status: 401, headers: { 'Access-Control-Allow-Origin': '*' } },
      )
    }

    const categories = await payload.find({
      collection: 'categories',
      where: {
        id: {
          in: idsArray,
        },
      },
      depth: 1, // Ensure media is populated
    })

    const normalizedCategories = categories.docs.map((category: Category) => {
      // Cast to Media to access properties safely
      const picture = category.picture as Media | null

      return {
        id: category.id,
        title: category.title,
        subtitle: category.subtitle,
        shortDescription: category.shortDescription,
        // 1. The original Image
        pictureUrl: picture?.url || null,
        // 2. The WebP Thumbnail (from your sizes object)
        thumbnail: picture?.sizes?.thumbnail?.url || null,
        // 3. The AVIF Thumbnail (from your sizes object)
        thumbnail_avif: picture?.sizes?.thumbnail_avif?.url || null,
      }
    })

    return NextResponse.json(normalizedCategories, {
      headers: { 'Access-Control-Allow-Origin': '*' },
    })
  } catch (error) {
    console.error(error)
    return NextResponse.json(
      { error: 'An error occurred' },
      { status: 500, headers: { 'Access-Control-Allow-Origin': '*' } },
    )
  }
}