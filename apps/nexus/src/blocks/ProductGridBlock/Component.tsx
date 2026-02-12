'use client'

import React, { useEffect, useState } from 'react'
import type { Product } from '@/payload-types'
import { Card } from '@/components/Card'
import { useFilters } from '@/providers/FilterProvider'

type Props = {
  headline?: string
  category: string // category ID
  limit?: number
  id?: string
}

export const ProductGridBlock: React.FC<Props> = ({ headline, category, limit }) => {
  const { filters } = useFilters()
  const [products, setProducts] = useState<Product[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const fetchProducts = async () => {
      setIsLoading(true)
      try {
        // Construct the query parameters for Payload CMS
        const params = new URLSearchParams()
        
        // Base category filter
        if (category) {
          params.append('where[category][equals]', category)
        }
        
        // Limit
        if (limit) {
          params.append('limit', String(limit))
        }
        
        // Brand filter
        if (filters.brands.length > 0) {
          params.append('where[brand][in]', filters.brands.join(','))
        }
        
        // Category/Subcategory filter (if you have subcategories)
        if (filters.categories.length > 0) {
          params.append('where[subcategory][in]', filters.categories.join(','))
        }
        
        // Tags filter
        if (filters.tags && filters.tags.length > 0) {
          params.append('where[tags][in]', filters.tags.join(','))
        }
        
        // Price filters (assuming you have a 'price' field)
        if (filters.minPrice !== undefined) {
          params.append('where[price][greater_than_equal]', String(filters.minPrice))
        }
        if (filters.maxPrice !== undefined) {
          params.append('where[price][less_than_equal]', String(filters.maxPrice))
        }

        const response = await fetch(`/api/products?${params.toString()}`)
        if (!response.ok) {
          throw new Error('Failed to fetch products')
        }
        const data = await response.json()
        setProducts(data.docs || [])
      } catch (error) {
        console.error('Error fetching products:', error)
        // Optionally, set an error state to show in the UI
      } finally {
        setIsLoading(false)
      }
    }

    fetchProducts()
  }, [category, limit, filters]) // Re-fetch when the base category or filters change

  return (
    <div className="prose dark:prose-invert max-w-none">
      {headline && <h2 className="mb-6 text-3xl font-bold">{headline}</h2>}
      
      {isLoading && (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {/* Show skeleton cards while loading */}
          {Array.from({ length: limit || 6 }).map((_, i) => (
            <div key={`skeleton-${i}`} className="animate-pulse">
              <div className="bg-gray-200 h-64 rounded-lg mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            </div>
          ))}
        </div>
      )}
      
      {!isLoading && products.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">
            Geen producten gevonden met de huidige filters.
          </p>
        </div>
      )}
      
      {!isLoading && products.length > 0 && (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <Card
              key={product.id}
              doc={{
                ...product,
                title: (product as any).title ?? (product as any).name ?? 'Geen titel'
              }}
              relationTo="posts"
            />
          ))}
        </div>
      )}
    </div>
  )
}