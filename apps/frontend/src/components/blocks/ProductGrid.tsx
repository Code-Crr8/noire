'use client';

import { useEffect, useState } from 'react';
import { ProductCard, ProductTeaser } from './ProductCard';
import { thumbHashToDataURL } from '@/lib/thumbhash-wrapper';

interface InitialProduct {
  id: number;
  thumbhash?: string | null;
}

interface ProductGridProps {
  headline?: string;
  categorySlug: string;
  initialProducts?: InitialProduct[];
  // 1. Add limit to props
  limit?: number; 
}

export function ProductGrid({ 
  headline, 
  categorySlug, 
  initialProducts = [], 
  limit = 20 // 2. Default to 20 if not provided
}: ProductGridProps) {
  
  const [products, setProducts] = useState<ProductTeaser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError(null);
      
      try {
        if (!categorySlug) return;

        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
        const apiUrl = new URL(baseUrl);
        
        // 3. Use the limit prop in the URL
        const url = `${apiUrl.origin}/api/products?category=${categorySlug}&limit=${limit}`;
        
        const apiKey = process.env.NEXT_PUBLIC_API_KEY || '';

        const res = await fetch(url, {
          headers: {
            'Accept': 'application/json',
            'NEXT_PUBLIC_API_KEY': apiKey,
          }
        });

        if (!res.ok) throw new Error(`Failed: ${res.status}`);

        const data = await res.json();
        setProducts(data);
      } catch (err) {
        console.error(err);
        setError("Impossible de charger les produits.");
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [categorySlug, limit]); // 4. Add limit to dependency array

  return (
    <div className="w-full py-8">
      {headline && <h2 className="text-3xl font-bold mb-6">{headline}</h2>}
      
      {error && <div className="text-red-500 mb-4">{error}</div>}

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
        
        {/* LOADING STATE */}
        {loading && (
          <>
            {initialProducts.length > 0 ? (
              initialProducts.map((p) => {
                const thumbhashUrl = p.thumbhash 
                  ? thumbHashToDataURL(Buffer.from(p.thumbhash, 'base64')) 
                  : undefined;
                return (
                  <ProductCard 
                    key={`initial-${p.id}`} 
                    isLoading={true} 
                    thumbhashUrl={thumbhashUrl}
                  />
                );
              })
            ) : (
              // Fallback skeleton count matches limit
              Array.from({ length: limit }).map((_, i) => (
                <ProductCard key={`skeleton-${i}`} isLoading={true} /> 
              ))
            )}
          </>
        )}

        {/* REAL DATA */}
        {!loading && products.map((product) => {
          const thumbhashUrl = product.thumbhash 
            ? thumbHashToDataURL(Buffer.from(product.thumbhash, 'base64')) 
            : undefined;
          return (
            <ProductCard 
              key={product.id} 
              product={product}
              thumbhashUrl={thumbhashUrl}
            />
          );
        })}

        {/* EMPTY STATE */}
        {!loading && !error && products.length === 0 && (
          <div className="col-span-full py-12 text-center bg-gray-50 rounded-lg">
            <p className="text-gray-500 text-lg">Geen producten gevonden.</p>
          </div>
        )}
      </div>
    </div>
  );
}