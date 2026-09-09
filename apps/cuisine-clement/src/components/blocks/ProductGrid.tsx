'use client';

import { useEffect, useState, useRef } from 'react';
import { ProductCard, ProductTeaser } from './ProductCard';
import { thumbHashToDataURL } from '@/lib/thumbhash-wrapper';
import { useFilters } from '@/providers/FilterProvider';

interface ProductGridProps {
  headline?: string;
  categorySlug?: string;
  initialProducts?: ProductTeaser[];
  limit?: number; 
}

export function ProductGrid({ 
  headline, 
  categorySlug, 
  initialProducts = [], 
  limit = 20 
}: ProductGridProps) {
  
  const { filters } = useFilters();

  const [products, setProducts] = useState<ProductTeaser[]>(initialProducts);
  const [loading, setLoading] = useState(initialProducts.length === 0);
  const [isRefetching, setIsRefetching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isInitialMount = useRef(true);

  useEffect(() => {
    // If this is the first client-side render and we have products from the server,
    // don't trigger a fetch. Let the user interact first.
    if (isInitialMount.current) {
      isInitialMount.current = false;
      if (initialProducts.length > 0) {
        return;
      }
    }

    async function fetchProducts() {
      // Show full skeleton loader only if the grid is empty. Otherwise, indicate a refetch.
      if (products.length === 0) {
        setLoading(true);
      } else {
        setIsRefetching(true);
      }
      setError(null);
      
      try {
        const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';
        const apiUrl = new URL('/api/store/products', baseUrl);
        
        const params = new URLSearchParams();
        params.append('limit', limit.toString());

        if (filters.category) {
          params.append('category', filters.category);
        } else if (categorySlug) {
          params.append('category', categorySlug);
        }
        
        if (filters.brand) {
          params.append('brand', filters.brand);
        }

        if (filters.tag) {
          params.append('tags', filters.tag);
        }

        if (filters.price && filters.price.length === 2) {
          params.append('minPrice', filters.price[0].toString());
          params.append('maxPrice', filters.price[1].toString());
        }

        apiUrl.search = params.toString();
        
        const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

        const res = await fetch(apiUrl.toString(), {
          headers: {
            'Accept': 'application/json',
            'NEXT_PUBLIC_API_KEY': apiKey,
          }
        });

        if (!res.ok) throw new Error(`Failed: ${res.status}`);

        const data = await res.json();
        setProducts(data.docs || data);
      } catch (err) {
        console.error(err);
        setError("Impossible de charger les produits.");
      } finally {
        setLoading(false);
        setIsRefetching(false);
      }
    }

    fetchProducts();
    
  }, [categorySlug, limit, filters]);

  return (
    <div className="w-full py-8">
      {headline && <h2 className="text-3xl font-bold mb-6">{headline}</h2>}
      
      {error && <div className="text-red-500 mb-4">{error}</div>}

      <div className="relative">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          
          {loading && (
            <>
                {Array.from({ length: limit }).map((_, i) => (
                  <ProductCard 
                    key={`skeleton-${i}`} 
                    isLoading={true} 
                    priority={i < 4}
                  /> 
                ))}
            </>
          )}

          {!loading && products.map((product, index) => {
            const thumbhashUrl = product.thumbhash 
              ? thumbHashToDataURL(Buffer.from(product.thumbhash, 'base64')) 
              : undefined;
            return (
              <ProductCard 
                key={product.id} 
                // 👇 CHANGE 1: Always pass the product, even during refetch
                product={product} 
                thumbhashUrl={thumbhashUrl}
                // 👇 CHANGE 2: isLoading is true if refetching OR if it's a skeleton
                isLoading={isRefetching}
                priority={index < 4}
              />

            );
          })}

          {!loading && !error && products.length === 0 && (
            <div className="col-span-full py-12 text-center bg-gray-50 rounded-lg">
              <p className="text-gray-500 text-lg">Geen producten gevonden.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}