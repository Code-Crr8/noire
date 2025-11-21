import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import type { Product, Media, Category } from '../../../payload-types'

// 1. OPTIONS Handler (Fixes CORS if ports differ)
export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, NEXT_PUBLIC_API_KEY',
    },
  })
}

// 2. GET Handler
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const categorySlug = searchParams.get('category')
  const limit = Number(searchParams.get('limit') || 12)
  
  // Initialize Payload
  const payload = await getPayload({ config: configPromise })

  try {
    let categoryIds: number[] = []

    // --- STEP A: Resolve Category Slug to IDs (including children) ---
    if (categorySlug) {
      // 1. Find the Main Category by Slug
      const mainCat = await payload.find({
        collection: 'categories',
        where: { slug: { equals: categorySlug } },
      })
      
      if (mainCat.docs.length > 0) {
        const mainId = mainCat.docs[0].id
        categoryIds.push(mainId)

        // 2. Find Sub-categories (e.g. Kaas is a child of Eten)
        const subCats = await payload.find({
          collection: 'categories',
          where: { parent: { equals: mainId } },
          limit: 100,
        })
        subCats.docs.forEach(sub => categoryIds.push(sub.id))
      } else {
        // Category not found? Return empty list
        return NextResponse.json([], {
            headers: { 'Access-Control-Allow-Origin': '*' }
        }) 
      }
    }

    // --- STEP B: Fetch Products ---
    const products = await payload.find({
      collection: 'products',
      where: {
        and: [
          { status: { equals: 'published' } }, // Only published
          // If we have categories, filter by them. If not, return all.
          categoryIds.length > 0 ? { categories: { in: categoryIds } } : {},
        ],
      },
      limit: limit,
      depth: 2, // Depth 2 ensures we get image sizes
      sort: '-createdAt',
    })

    // --- STEP C: Format Data for Frontend ---
    const normalizedProducts = products.docs.map((product: Product) => {
      // Handle Media (Array -> Single Item)
      const mediaArray = product.media as Media[] | null
      const mainImage = mediaArray && mediaArray.length > 0 ? mediaArray[0] : null

      // Handle Price (Complex Block Logic)
      let displayPrice = 0
      const typeBlock = product.productType && product.productType.length > 0 
        ? product.productType[0] 
        : null

      if (typeBlock) {
        if (typeBlock.blockType === 'simple') {
          displayPrice = typeBlock.price
        } else if (typeBlock.blockType === 'weighted') {
          displayPrice = typeBlock.pricePerUnit
        } else if (typeBlock.blockType === 'variable') {
          if (typeBlock.variants && typeBlock.variants.length > 0) {
             const prices = typeBlock.variants.map(v => v.price)
             displayPrice = Math.min(...prices)
          }
        }
      }

      return {
        id: product.id,
        name: product.name,
        slug: product.slug,
        price: displayPrice,
        categories: (product.categories as Category[] || []).map((c) => ({ title: c.title })),
        
        // Images
        pictureUrl: mainImage?.url || null,
        thumbnail: mainImage?.sizes?.thumbnail?.url || null,
        thumbnail_avif: mainImage?.sizes?.thumbnail_avif?.url || null,
        thumbhash: mainImage?.thumbhash || null,
      }
    })

    // --- STEP D: Return JSON with CORS Headers ---
    return NextResponse.json(normalizedProducts, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, NEXT_PUBLIC_API_KEY',
      },
    })

  } catch (error) {
    console.error('API Error:', error)
    return NextResponse.json(
        { error: 'Server Error' }, 
        { 
            status: 500, 
            headers: { 'Access-Control-Allow-Origin': '*' } 
        }
    )
  }
}