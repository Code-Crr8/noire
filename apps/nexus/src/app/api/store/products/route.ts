import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import type { Product, Media, Category } from '../../../../payload-types'

// 1. OPTIONS Handler (CORS)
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
  
  const categorySlugs = searchParams.get('category')?.split(',') || []
  const brandSlugs = searchParams.get('brand')?.split(',') || []
  const tagsString = searchParams.get('tags') || searchParams.get('tag')
  
  const minPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : null
  const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : null
  
  const rawLimit = Number(searchParams.get('limit') || 12)
  const fetchLimit = (minPrice || maxPrice) ? 100 : rawLimit 

  const payload = await getPayload({ config: configPromise })

  try {
    const queryConstraints: any[] = [
      { status: { equals: 'published' } }
    ]

    // --- 1. CATEGORY FILTER (FIXED WITH RECURSION) ---
    if (categorySlugs.length > 0) {
      // A. Find the ID(s) of the requested slug(s) (e.g. "voedsel")
      const categoryDocs = await payload.find({
        collection: 'categories',
        where: { slug: { in: categorySlugs } },
        depth: 0,
      })
      
      if (categoryDocs.docs.length > 0) {
        // Start with the parent IDs (e.g. ID of "Voedsel")
        let targetCategoryIds = categoryDocs.docs.map(c => c.id)

        // B. Recursively find all Children, Grandchildren, etc.
        // We use a loop to keep finding children until we hit the bottom of the tree.
        let categoriesToCheck = [...targetCategoryIds]

        while (categoriesToCheck.length > 0) {
           const children = await payload.find({
              collection: 'categories',
              where: { parent: { in: categoriesToCheck } },
              limit: 1000, 
              depth: 0,
           })

           if (children.docs.length > 0) {
              const childIds = children.docs.map(c => c.id)
              
              // Add children to the list of IDs we want to query products for
              targetCategoryIds = [...targetCategoryIds, ...childIds]
              
              // Set the loop to check *these* children for their own children in the next pass
              categoriesToCheck = childIds
           } else {
              // No more children found, stop the loop
              break;
           }
        }

        // C. Query products that belong to the Parent OR any Child
        queryConstraints.push({ categories: { in: targetCategoryIds } })

      } else {
        return NextResponse.json([], { headers: { 'Access-Control-Allow-Origin': '*' } })
      }
    }

    // --- 2. BRAND FILTER ---
    if (brandSlugs.length > 0) {
      const brandDocs = await payload.find({
        collection: 'brands',
        where: { slug: { in: brandSlugs } }, // Ensure your brands collection uses 'slug'
        depth: 0,
      })

      if (brandDocs.docs.length > 0) {
        const brandIds = brandDocs.docs.map(b => b.id)
        queryConstraints.push({ brand: { in: brandIds } })
      } else {
        return NextResponse.json([], { headers: { 'Access-Control-Allow-Origin': '*' } })
      }
    }

    // --- 3. TAGS FILTER ---
    if (tagsString) {
      const tagValues = tagsString.split(',')
      
      const tagDocs = await payload.find({
        collection: 'tags', 
        where: { slug: { in: tagValues } }, // Ensure tags use 'slug'
        limit: 100,
        depth: 0,
      })

      if (tagDocs.docs.length > 0) {
        const tagIds = tagDocs.docs.map(t => t.id)
        queryConstraints.push({ tags: { in: tagIds } })
      } else {
        return NextResponse.json([], { headers: { 'Access-Control-Allow-Origin': '*' } })
      }
    }

    // --- 4. FETCH PRODUCTS ---
    const products = await payload.find({
      collection: 'products',
      where: {
        and: queryConstraints,
      },
      limit: fetchLimit,
      depth: 2, 
      sort: '-createdAt',
    })

    // --- 5. NORMALIZE DATA ---
    let normalizedProducts = products.docs.map((product: Product) => {
      const mediaArray = product.media as Media[] | null
      const mainImage = mediaArray && mediaArray.length > 0 ? mediaArray[0] : null

      // Handle Price Logic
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
    
    // 👇 UPDATE THIS SECTION
    categories: (product.categories as Category[] || []).map((c) => ({ 
      id: c.id,
      title: c.title, 
      slug: c.slug // <--- THIS WAS MISSING
    })),
    
    pictureUrl: mainImage?.url || null,
    thumbnail: mainImage?.sizes?.thumbnail?.url || null,
    thumbnail_avif: mainImage?.sizes?.thumbnail_avif?.url || null,
    thumbhash: mainImage?.thumbhash || null,
  }
})

    // --- 6. IN-MEMORY PRICE FILTER ---
    if (minPrice !== null || maxPrice !== null) {
      normalizedProducts = normalizedProducts.filter(p => {
        if (minPrice !== null && p.price < minPrice) return false
        if (maxPrice !== null && p.price > maxPrice) return false
        return true
      })
    }

    if (normalizedProducts.length > rawLimit) {
        normalizedProducts = normalizedProducts.slice(0, rawLimit)
    }

    // --- 7. RETURN RESPONSE ---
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
        { status: 500, headers: { 'Access-Control-Allow-Origin': '*' } }
    )
  }
}