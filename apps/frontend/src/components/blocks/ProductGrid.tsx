'use client';

import { useEffect, useState } from 'react';
import { ProductCard, ProductTeaser } from './ProductCard';
import { thumbHashToDataURL } from '@/lib/thumbhash-wrapper';
import { useFilters } from '@/providers/FilterProvider';

interface InitialProduct {
  id: number;
  thumbhash?: string | null;
  // We need to support the full shape if possible, or partial
  [key: string]: any; 
}

interface ProductGridProps {
  headline?: string;
  categorySlug?: string;
  initialProducts?: any[]; // Allow flexible type for initial data
  limit?: number; 
}

export function ProductGrid({ 
  headline, 
  categorySlug, 
  initialProducts = [], 
  limit = 20 
}: ProductGridProps) {
  
  const { filters } = useFilters();

  // FIX 1: Initialize State with Server Data immediately
  const [products, setProducts] = useState<any[]>(initialProducts);
  
  // FIX 2: Only show 'loading' if we have NO products and NO server data
  const [loading, setLoading] = useState(initialProducts.length === 0);
  
  const [error, setError] = useState<string | null>(null);
  const [hasMounted, setHasMounted] = useState(false);

  // Mark when client-side JS takes over
  useEffect(() => {
    setHasMounted(true);
  }, []);

  useEffect(() => {
    // If we just mounted and have initial products, don't fetch again immediately
    // Only fetch if filters change (category, brand, tags, price)
    const isFilterActive = filters.category || filters.brand || filters.tag || (filters.price && filters.price[1] !== 100);
    
    // If no filters active and we have initial data, skip fetch
    if (!isFilterActive && initialProducts.length > 0 && !hasMounted) {
      return;
    }

    async function fetchProducts() {
      setLoading(true);
      setError(null);
      
      try {
        // Using Relative URL so the Rewrite Proxy handles the domain
        const apiUrl = new URL('/api/store/products', window.location.origin);
        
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
        
        const res = await fetch(apiUrl.toString(), {
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store'
        });

        if (!res.ok) throw new Error(`Failed: ${res.status}`);

        const data = await res.json();
        setProducts(data.docs || data);
      } catch (err) {
        console.error(err);
        setError("Impossible de charger les produits.");
      } finally {
        setLoading(false);
      }
    }

    // Only fetch if filters change OR we didn't have initial data
    if (hasMounted || initialProducts.length === 0) {
      fetchProducts();
    }
    
  }, [categorySlug, limit, filters, hasMounted]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="w-full py-8">
      {headline && <h2 className="text-3xl font-bold mb-6" style={{ color: 'var(--on-background)' }}>{headline}</h2>}
      
      {error && <div className="text-red-500 mb-4">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        
        {/* LOADING SKELETONS */}
        {loading && (
           <>
              {Array.from({ length: limit }).map((_, i) => (
                <ProductCard 
                  key={`skeleton-${i}`} 
                  isLoading={true} 
                  priority={false}
                /> 
              ))}
           </>
        )}

        {/* PRODUCTS */}
        {!loading && products.map((product, index) => {
          const thumbhashUrl = product.thumbhash 
            ? thumbHashToDataURL(Buffer.from(product.thumbhash, 'base64')) 
            : undefined;
            
          return (
            <ProductCard 
              key={product.id || index} 
              product={product}
              thumbhashUrl={thumbhashUrl}
              // 3. PRIORITY: Force browser to load top 8 images immediately
              priority={index < 8} 
            />
          );
        })}

        {!loading && !error && products.length === 0 && (
          <div className="col-span-full py-12 text-center rounded-lg" style={{ backgroundColor: 'var(--surface-variant)' }}>
            <p className="text-lg opacity-60">Geen producten gevonden.</p>
          </div>
        )}
      </div>
    </div>
  );
}