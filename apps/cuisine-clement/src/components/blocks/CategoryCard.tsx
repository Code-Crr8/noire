'use client';

import Image from 'next/image';
import { useState } from 'react';
import Link from 'next/link';

export interface CategoryTeaser {
  id: number;
  title: string;
  slug?: string;
  subtitle: string | null;
  shortDescription: string | null;
  pictureUrl: string | null;
  thumbnail: string | null;
  thumbnail_avif: string | null;
}

interface CategoryCardProps {
  category?: CategoryTeaser;
  thumbhashUrl?: string;
  isLoading?: boolean;
  basePageSlug?: string;
}

export function CategoryCard({ 
  category, 
  thumbhashUrl, 
  isLoading = false,
  basePageSlug 
}: CategoryCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  
  const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
  
  const imagePath = category?.thumbnail_avif || category?.thumbnail || category?.pictureUrl;

  const imageUrl = imagePath 
    ? (imagePath.startsWith('http') 
        ? imagePath 
        : new URL(imagePath, backendOrigin).href)
    : '';

  const targetPage = basePageSlug || 'artikelen';
  
  // 👇 THE CHANGE: Use URL Segments instead of Query Params
  // Result: /catering/kaas
  const href = category?.slug 
    ? `/${targetPage}/${category.slug}` 
    : '#';

  return (
    <Link 
      href={href} 
      // Removed scroll={false} because we are navigating to a new "page" (conceptually), 
      // so jumping to top is usually better behavior here.
      className={`group block h-full ${isLoading ? 'pointer-events-none' : ''}`}
    >
      {/* 
         M3 CARD CONTAINER 
         - bg-surface-container-low: Subtle background tint
         - border-outline-variant: Soft border for definition
         - hover:shadow-md: Elevation lift
      */}
      <div className="relative h-full flex flex-col rounded-2xl overflow-hidden transition-all duration-300 bg-surface-container-low border border-outline-variant hover:shadow-md hover:-translate-y-1">
        
        {/* M3 STATE LAYER (Hover Tint) */}
        <div className="absolute inset-0 bg-on-surface opacity-0 group-hover:opacity-[0.08] transition-opacity duration-200 z-10 pointer-events-none" />

        {/* --- IMAGE AREA --- */}
        <div className="relative h-48 w-full bg-surface-variant shrink-0 overflow-hidden">
          
          {thumbhashUrl && (
            <div
              className="absolute inset-0 w-full h-full"
              style={{
                backgroundImage: `url(${thumbhashUrl})`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                filter: 'blur(8px)',
                transform: 'scale(1.1)',
                opacity: imageLoaded ? 0 : 1,
                transition: 'opacity 0.3s ease-in-out',
              }}
            />
          )}
          
          {category && imageUrl && (
            <Image
              src={imageUrl}
              alt={category.title || 'Category'}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
              className={`object-cover transition-all duration-700 group-hover:scale-105 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              onLoad={() => setImageLoaded(true)}
            />
          )}
        </div>
        
        {/* --- TEXT AREA --- */}
        <div className="p-5 flex-grow flex flex-col relative z-20">
          <div style={{ 
            filter: (isLoading || !category) || (!!imageUrl && !imageLoaded) ? 'blur(2px)' : 'none',
            opacity: (isLoading || !category) || (!!imageUrl && !imageLoaded) ? 0.7 : 1,
            transition: 'all 0.3s ease-in-out',
            userSelect: isLoading ? 'none' : 'auto'
          }}>
            
            {/* Title */}
            <h3 className="text-xl font-medium leading-tight mb-1 text-on-surface font-serif">
              {category?.title || 'Categorie'}
            </h3>
            
            {/* Subtitle */}
            <p className="text-xs font-bold tracking-wide uppercase text-secondary mb-3">
              {category?.subtitle || 'Selectie'}
            </p>

            {/* Description */}
            <p className="text-sm text-on-surface-variant line-clamp-2 leading-relaxed">
              {category?.shortDescription || 'Ontdek onze collectie'}
            </p>
          </div>
        </div>

      </div>
    </Link>
  );
}