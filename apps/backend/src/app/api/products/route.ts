import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'
import configPromise from '@payload-config'
import type { Product, Media, Category } from '../../../payload-types'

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
  
  // --- Parse Parameters ---
  const categorySlug = searchParams.get('category')
  const brandSlug = searchParams.get('brand')
  
  // Support both ?tags=... and ?tag=...
  const tagsString = searchParams.get('tags') || searchParams.get('tag')
  
  const minPrice = searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : null
  const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : null
  
  const rawLimit = Number(searchParams.get('limit') || 12)
  // Fetch extra items if filtering by price (since we filter price in memory)
  const fetchLimit = (minPrice || maxPrice) ? 100 : rawLimit 

  const payload = await getPayload({ config: configPromise })

  try {
    const queryConstraints: any[] = [
      { status: { equals: 'published' } }
    ]

    // --- 1. RECURSIVE CATEGORY FILTER ---
    if (categorySlug && categorySlug !== '') {
      // A. Find the Main Category by Slug
      const mainCat = await payload.find({
        collection: 'categories',
        where: { slug: { equals: categorySlug } },
        depth: 0,
      })
      
      if (mainCat.docs.length > 0) {
        const mainId = mainCat.docs[0].id
        
        // Initialize list with the selected category
        const allCategoryIds = [mainId]
        
        // IDs to check in the next loop iteration
        let parentsToCheck = [mainId]

        // B. Loop until we hit the bottom of the tree
        while (parentsToCheck.length > 0) {
          const children = await payload.find({
            collection: 'categories',
            where: { 
              parent: { in: parentsToCheck } 
            },
            limit: 1000, 
            depth: 0, // Keep it fast, we only need IDs
          })

          if (children.docs.length > 0) {
            const childIds = children.docs.map(child => child.id)
            
            // Add found children to the master list
            allCategoryIds.push(...childIds)
            
            // Set these as the new parents to check for the next level down
            parentsToCheck = childIds
          } else {
            // No more children found, stop the loop
            parentsToCheck = []
          }
        }
        
        // C. Filter products that belong to ANY of these categories
        queryConstraints.push({ categories: { in: allCategoryIds } })
      } else {
        // Category slug provided but not found in DB? Return empty result.
        return NextResponse.json([], { headers: { 'Access-Control-Allow-Origin': '*' } })
      }
    }

    // --- 2. BRAND FILTER ---
    if (brandSlug) {
      const brandDocs = await payload.find({
        collection: 'brands',
        where: { slug: { equals: brandSlug } },
      })

      if (brandDocs.docs.length > 0) {
        queryConstraints.push({ brand: { equals: brandDocs.docs[0].id } })
      } else {
        return NextResponse.json([], { headers: { 'Access-Control-Allow-Origin': '*' } })
      }
    }

    // --- 3. TAGS FILTER ---
    if (tagsString) {
      const tagValues = tagsString.split(',')
      
      // Searching by 'name' as per your config
      const tagDocs = await payload.find({
        collection: 'tags', 
        where: { name: { in: tagValues } }, 
        limit: 100,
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
      depth: 2, // Need depth to get image URLs and nested blocks
      sort: '-createdAt',
    })

    // --- 5. NORMALIZE DATA ---
    let normalizedProducts = products.docs.map((product: Product) => {
      // Handle Media
      const mediaArray = product.media as Media[] | null
      const mainImage = mediaArray && mediaArray.length > 0 ? mediaArray[0] : null

      // Handle Price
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
        // Ensure categories exist and map to titles
        categories: (product.categories as Category[] || []).map((c) => ({ title: c.title })),
        
        // Images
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

    // Apply final limit if we fetched extra for sorting/filtering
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