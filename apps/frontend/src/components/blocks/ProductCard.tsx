'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';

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
      {/* 
         M3 CARD CONTAINER
         1. bg-surface-container-low: The official M3 color for cards (subtle tint).
         2. border-outline-variant: Adds a very soft border for low-contrast themes.
         3. hover:shadow-md: Elevation increase on hover.
      */}
      <div className="relative h-full flex flex-col rounded-2xl overflow-hidden transition-all duration-300 bg-surface-container-low border border-outline-variant hover:shadow-md hover:-translate-y-1">
        
        {/* 
           M3 STATE LAYER
           Instead of just getting darker, M3 adds a colored overlay (State Layer).
           We use 'bg-on-surface' at very low opacity to create that interaction tint.
        */}
        <div className="absolute inset-0 bg-on-surface opacity-0 group-hover:opacity-[0.08] transition-opacity duration-200 z-10 pointer-events-none" />

        {/* --- IMAGE AREA --- */}
        {/* bg-surface-variant: Placeholder color matches the theme */}
        <div className="relative aspect-[4/3] w-full bg-surface-variant overflow-hidden">
          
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
              className={`object-cover transition-all duration-700 group-hover:scale-105 ${
                imageLoaded && !isLoading ? 'opacity-100' : 'opacity-0'
              }`}
              onLoad={() => setImageLoaded(true)}
            />
          )}
        </div>

        {/* --- TEXT AREA --- */}
        <div className="p-5 flex flex-col flex-grow relative z-20">
          
          <div 
            className="flex flex-col flex-grow"
            style={{
              transition: 'opacity 0.3s',
              opacity: isLoading || !product ? 0.5 : 1,
              filter: isLoading || !product ? 'blur(2px)' : 'none'
            }}
          >
            {/* Category: Uses 'text-secondary' */}
            {product?.categories?.[0] && (
              <span className="text-[11px] font-bold tracking-widest uppercase text-secondary mb-2">
                {product.categories[0].title}
              </span>
            )}

            {/* Title: Uses 'text-on-surface' */}
            {/* Note: I removed font-serif to let it inherit your global theme font, 
                but added font-medium for that M3 look. */}
            <h3 className="text-xl font-medium text-on-surface mb-2 leading-tight">
              {product?.name || 'Product laden...'}
            </h3>

            {/* Price: Uses 'text-primary' */}
            <div className="mt-auto pt-2 flex items-center justify-between">
              <span className="font-bold text-lg text-primary">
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