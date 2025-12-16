'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
// We don't need the shadcn Card wrapper anymore, a simple div gives us more control
// import { Card, CardContent } from "@/components/ui/card"; 

export interface ProductTeaser {
  id: number | string;
  name: string;
  slug: string;
  price: number | null;
  pictureUrl?: string | null;
  thumbnail?: string | null;      
  thumbnail_avif?: string | null; 
  thumbhash?: string | null;
  categories?: { title: string }[];
}

interface ProductCardProps {
  product?: ProductTeaser;
  thumbhashUrl?: string;
  isLoading?: boolean;
  priority?: boolean;
}

export function ProductCard({ 
  product, 
  thumbhashUrl, 
  isLoading = false,
  priority = false 
}: ProductCardProps) {
  
  const [imageLoaded, setImageLoaded] = useState(false);
  const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
  const imagePath = product?.thumbnail_avif || product?.thumbnail || product?.pictureUrl;
  
  const imageUrl = imagePath 
    ? (imagePath.startsWith('http') ? imagePath : new URL(imagePath, backendOrigin).href)
    : null;

  useEffect(() => {
    setImageLoaded(false);
  }, [imageUrl]);

  return (
    <Link 
      href={`/products/${product?.slug || '#'}`} 
      className={`group block h-full ${isLoading ? 'pointer-events-none' : ''}`}
    >
      {/* Container: Removed border, added soft shadow, rounded corners, white background */}
      <div className="h-full flex flex-col rounded-2xl bg-white overflow-hidden transition-all duration-300 hover:shadow-xl hover:-translate-y-1 shadow-sm">
        
        {/* --- IMAGE AREA --- */}
        {/* Changed aspect ratio to 4/3 for a slightly taller, more elegant look */}
        <div className="relative aspect-[4/3] w-full bg-gray-100 overflow-hidden">
          
          {thumbhashUrl && (
            <div
              className="absolute inset-0 w-full h-full"
              style={{
                backgroundImage: `url(${thumbhashUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter: 'blur(8px)',
                transform: 'scale(1.1)', 
                opacity: imageLoaded && !isLoading ? 0 : 1, 
                transition: 'opacity 0.5s ease-in-out',
              }}
            />
          )}

          {product && imageUrl && (
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              priority={priority}
              sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 25vw"
              // Add group-hover scale for a subtle zoom effect
              className={`object-cover transition-all duration-700 group-hover:scale-105 ${
                imageLoaded && !isLoading ? 'opacity-100' : 'opacity-0'
              }`}
              onLoad={() => setImageLoaded(true)}
            />
          )}
          
          {/* Optional: Add a "Quick Add" button overlay that appears on hover? */}
        </div>

        {/* --- TEXT AREA --- */}
        <div className="p-5 flex flex-col flex-grow">
          
          <div 
            className="flex flex-col flex-grow"
            style={{
              transition: 'opacity 0.3s',
              opacity: isLoading || !product ? 0.5 : 1,
              filter: isLoading || !product ? 'blur(2px)' : 'none'
            }}
          >
            {/* Category Label: Made smaller, lighter, and spaced better */}
            {product?.categories?.[0] && (
              <span className="text-[10px] font-bold tracking-widest uppercase text-gray-400 mb-2">
                {product.categories[0].title}
              </span>
            )}

            {/* Title: Use Serif font for premium feel, larger line-height */}
            <h3 className="font-serif text-xl font-medium text-gray-900 mb-2 leading-tight group-hover:text-[var(--primary)] transition-colors">
              {product?.name || 'Product laden...'}
            </h3>

            {/* Price: Pushed to bottom */}
            <div className="mt-auto flex items-center justify-between">
              <span className="font-bold text-lg" style={{ color: 'var(--primary)' }}>
                {product?.price 
                  ? `€${product.price.toFixed(2)}` 
                  : <span className="text-sm opacity-50">--</span>
                }
              </span>
            </div>
          </div>

        </div>
      </div>
    </Link>
  );
}