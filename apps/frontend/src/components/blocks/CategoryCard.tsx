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
  pictureUrl: string | null;
  thumbnail: string | null;
  thumbnail_avif: string | null;
}

interface CategoryCardProps {
  category?: CategoryTeaser;
  thumbhashUrl?: string;
  isLoading?: boolean;
  // 👇 1. ADD NEW PROP
  basePageSlug?: string;
}

export function CategoryCard({ 
  category, 
  thumbhashUrl, 
  isLoading = false,
  // 👇 2. DESTRUCTURE PROP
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

  // 👇 3. DYNAMIC LINK LOGIC
  // If basePageSlug comes from API (e.g., "catering"), use it.
  // Fallback to 'artikelen' (or 'shop') if something goes wrong.
  const targetPage = basePageSlug || 'artikelen';

  // Construct URL: /catering?category=kaas
  const href = category?.slug 
    ? `/${targetPage}?category=${category.slug}` 
    : '#';

  return (
    <Link 
      href={href} // 👈 USE DYNAMIC HREF
      scroll={false} // Prevents page jump if filtering on the same page
      className={`block h-full ${isLoading ? 'pointer-events-none' : ''}`}
    >
      <Card className="overflow-hidden h-full flex flex-col hover:shadow-md transition-shadow">
        <CardContent className="p-0 flex-grow flex flex-col">
          
          {/* --- IMAGE AREA --- */}
          <div className="relative h-48 w-full bg-gray-100 shrink-0">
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
              filter: (isLoading || !category) || (!!imageUrl && !imageLoaded) ? 'blur(4px)' : 'none',
              opacity: (isLoading || !category) || (!!imageUrl && !imageLoaded) ? 0.7 : 1,
              transition: 'all 0.3s ease-in-out',
              userSelect: isLoading ? 'none' : 'auto'
            }}>
              
              <h3 className="text-lg font-bold line-clamp-1">
                {category?.title || 'gerechten'}
              </h3>
              
              <p className="text-sm font-medium text-primary mb-1">
                {category?.subtitle || 'Artisanale selectie'}
              </p>

              <p className="text-sm text-gray-500 line-clamp-2 mt-2">
                {category?.shortDescription || 'Indulge your senses'}
              </p>
            </div>
          </div>

        </CardContent>
      </Card>
    </Link>
  );
}