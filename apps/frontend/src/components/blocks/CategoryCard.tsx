'use client';

import Image from 'next/image';
import { Card, CardContent } from "@/components/ui/card";
import { useState } from 'react';
import Link from 'next/link';

export interface CategoryTeaser {
  id: number;
  title: string;
  slug?: string;
  subtitle: string | null;
  shortDescription: string | null;
  // Images from your API
  pictureUrl: string | null;     // Original
  thumbnail: string | null;      // WebP
  thumbnail_avif: string | null; // AVIF
}

interface CategoryCardProps {
  category?: CategoryTeaser;
  thumbhashUrl?: string;
  isLoading?: boolean;
}

export function CategoryCard({ category, thumbhashUrl, isLoading = false }: CategoryCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  
  const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
  
  // Logic: 1. AVIF, 2. WebP, 3. Original
  const imagePath = category?.thumbnail_avif || category?.thumbnail || category?.pictureUrl;

  // Handle both local and S3 URLs
  const imageUrl = imagePath 
    ? (imagePath.startsWith('http') 
        ? imagePath 
        : new URL(imagePath, backendOrigin).href)
    : '';

  return (
    <Link 
      href={`/categories/${category?.slug || '#'}`} 
      className={`block h-full ${isLoading ? 'pointer-events-none' : ''}`}
    >
      <Card className="overflow-hidden h-full flex flex-col hover:shadow-md transition-shadow">
        <CardContent className="p-0 flex-grow flex flex-col">
          
          {/* --- IMAGE AREA --- */}
          <div className="relative h-48 w-full bg-gray-100 shrink-0">
            {/* 1. Thumbhash Placeholder (Immediate Blur) */}
            {thumbhashUrl && (
              <div
                className="absolute inset-0 w-full h-full"
                style={{
                  backgroundImage: `url(${thumbhashUrl})`,
                  backgroundSize: 'cover',
                  backgroundPosition: 'center',
                  filter: 'blur(4px)',
                  transform: 'scale(1.0)',
                  opacity: imageLoaded ? 0 : 1,
                  transition: 'opacity 0.3s ease-in-out',
                }}
              />
            )}
            
            {/* 2. Actual Image */}
            {category && imageUrl && (
              <Image
                src={imageUrl}
                alt={category.title || 'Category'}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                className="object-cover"
                onLoad={() => setImageLoaded(true)}
              />
            )}
          </div>
          
          {/* --- TEXT AREA --- */}
          <div className="p-4 flex-grow flex flex-col">
            <div style={{ 
              filter: isLoading || !category ? 'blur(4px)' : 'none',
              opacity: isLoading || !category ? 0.7 : 1,
              transition: 'all 0.3s ease-in-out',
              userSelect: isLoading ? 'none' : 'auto'
            }}>
              
              {/* Title Fallback */}
              <h3 className="text-lg font-bold line-clamp-1">
                {category?.title || 'Titre de catégorie'}
              </h3>
              
              {/* Subtitle Fallback */}
              <p className="text-sm font-medium text-primary mb-1">
                {category?.subtitle || 'Collection sélectionnée'}
              </p>

              {/* Description Fallback - acts as the skeleton shape */}
              <p className="text-sm text-gray-500 line-clamp-2 mt-2">
                {category?.shortDescription || 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor.'}
              </p>
            </div>
          </div>

        </CardContent>
      </Card>
    </Link>
  );
}