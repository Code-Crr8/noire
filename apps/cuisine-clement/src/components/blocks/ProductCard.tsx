'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { getMediaUrl } from '@/lib/media';
import useProductAnalytics from '@/components/analytics/useProductAnalytics';

export interface ProductTeaser {
  id: number | string;
  name: string;
  slug: string;
  price: number | null;
  pictureUrl?: string | null;
  thumbnail?: string | null;      
  thumbnail_avif?: string | null; 
  thumbhash?: string | null;
  // 👇 UPDATE: We need the category slug to build the link!
  categories?: { title: string; slug?: string }[];
}

interface ProductCardProps {
  product?: ProductTeaser;
  thumbhashUrl?: string;
  isLoading?: boolean;
  priority?: boolean;
  // 👇 UPDATE: Context to know which "Shop" we are in
  basePageSlug?: string;
}

export function ProductCard({ 
  product, 
  thumbhashUrl, 
  isLoading = false,
  priority = false,
  basePageSlug 
}: ProductCardProps) {
  
  const [imageLoaded, setImageLoaded] = useState(false);
  const imagePath = product?.thumbnail_avif || product?.thumbnail || product?.pictureUrl;
  const imageUrl = getMediaUrl(imagePath);

  useEffect(() => {
    setImageLoaded(false);
  }, [imageUrl]);

  // 👇 LINK LOGIC
  // 1. Determine Shop: Use prop or fallback to 'catering'
  const shopSlug = basePageSlug || 'catering';
  
  // 2. Determine Category: Use first category or fallback to 'algemeen' (general)
  const categorySlug = product?.categories?.[0]?.slug || 'algemeen';
  
  // 3. Construct Deep Link: /catering/wijn/nocturne
  const href = product?.slug 
    ? `/${shopSlug}/${categorySlug}/${product.slug}` 
    : '#';
  const { ref, onHover, onClick } = useProductAnalytics(product)

  return (
    <Link
      href={href}
      className={`group block h-full ${isLoading ? 'pointer-events-none' : ''}`}
      onClick={() => onClick()}
    >
      {/* M3 Card Container */}
      <div ref={ref as any} className="relative h-full flex flex-col rounded-2xl overflow-hidden transition-all duration-300 bg-surface-container-low border border-outline-variant hover:shadow-md hover:-translate-y-1" onMouseEnter={onHover}>
        
        {/* M3 State Layer */}
        <div className="absolute inset-0 bg-on-surface opacity-0 group-hover:opacity-[0.08] transition-opacity duration-200 z-10 pointer-events-none" />

        {/* --- IMAGE AREA --- */}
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
            {/* Category Label */}
            {product?.categories?.[0] && (
              <span className="text-[11px] font-bold tracking-widest uppercase text-secondary mb-2">
                {product.categories[0].title}
              </span>
            )}

            {/* Title */}
            <h3 className="text-xl font-medium text-on-surface mb-2 leading-tight">
              {product?.name || 'Product laden...'}
            </h3>

            {/* Price */}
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