'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Card, CardContent } from "@/components/ui/card";

export interface ProductTeaser {
  id: number | string;
  name: string;
  slug: string;
  price: number | null;
  // Image fields
  pictureUrl?: string | null;
  thumbnail?: string | null;      // WebP
  thumbnail_avif?: string | null; // AVIF
  thumbhash?: string | null;
  // Categories (optional, for the subtitle)
  categories?: { title: string }[];
}

interface ProductCardProps {
  product?: ProductTeaser;
  thumbhashUrl?: string;
  isLoading?: boolean;
  priority?: boolean; // For LCP optimization on the first few items
}

export function ProductCard({ 
  product, 
  thumbhashUrl, 
  isLoading = false,
  priority = false 
}: ProductCardProps) {
  
  const [imageLoaded, setImageLoaded] = useState(false);

  // 1. Get Backend URL for relative paths
  const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';

  // 2. Resolve Image Path (AVIF > WebP > Original)
  const imagePath = product?.thumbnail_avif || product?.thumbnail || product?.pictureUrl;

  // 3. Construct Full URL
  const imageUrl = imagePath 
    ? (imagePath.startsWith('http') 
        ? imagePath 
        : new URL(imagePath, backendOrigin).href)
    : null;

  // 4. THE FIX: Reset image state when the URL changes.
  // This prevents the "Blur -> Sharp -> Blur" glitch when filtering.
  useEffect(() => {
    setImageLoaded(false);
  }, [imageUrl]);

  return (
    <Link 
      href={`/products/${product?.slug || '#'}`} 
      className={`block h-full transition-opacity duration-300 ${isLoading ? 'pointer-events-none' : ''}`}
    >
      <Card className="overflow-hidden h-full flex flex-col hover:shadow-lg transition-shadow border-none shadow-sm">
        <CardContent className="p-0 flex-grow flex flex-col">
          
          {/* --- IMAGE AREA --- */}
          <div className="relative aspect-[4/3] w-full bg-gray-100 overflow-hidden">
            
            {/* A. Thumbhash / Blur Placeholder */}
            {/* Visible if: We have a hash AND (Image isn't loaded OR we are refetching) */}
            {thumbhashUrl && (
              <div
                className="absolute inset-0 w-full h-full"
                style={{
                  backgroundImage: `url(${thumbhashUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  filter: 'blur(8px)', // Strong blur for placeholder
                  transform: 'scale(1.1)', // Scale up slightly to hide blurred edges
                  opacity: imageLoaded && !isLoading ? 0 : 1, // Hide when loaded
                  transition: 'opacity 0.5s ease-in-out',
                }}
              />
            )}

            {/* B. Actual Image */}
            {product && imageUrl && (
              <Image
                src={imageUrl}
                alt={product.name}
                fill
                priority={priority}
                sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 25vw"
                className={`object-cover transition-opacity duration-500 ${
                  imageLoaded && !isLoading ? 'opacity-100' : 'opacity-0'
                }`}
                onLoad={() => setImageLoaded(true)}
              />
            )}
          </div>

          {/* --- TEXT AREA --- */}
          <div className="p-4 flex flex-col flex-grow bg-surface text-on-surface">
            
            {/* Loading / Skeleton State for Text */}
            <div 
              style={{
                transition: 'opacity 0.3s',
                opacity: isLoading || !product ? 0.5 : 1,
                filter: isLoading || !product ? 'blur(2px)' : 'none'
              }}
            >
              {/* Category Label (Optional) */}
              {product?.categories?.[0] && (
                <p className="text-xs text-secondary mb-1 uppercase tracking-wide font-semibold">
                  {product.categories[0].title}
                </p>
              )}

              {/* Product Name */}
              <h3 className="font-bold text-lg mb-2 line-clamp-2 leading-tight">
                {product?.name || 'Product laden...'}
              </h3>

              {/* Price */}
              <p className="font-bold text-primary text-xl mt-auto">
                {product?.price 
                  ? `€${product.price.toFixed(2)}` 
                  : <span className="text-sm opacity-50">--</span>
                }
              </p>
            </div>

          </div>
        </CardContent>
      </Card>
    </Link>
  );
}