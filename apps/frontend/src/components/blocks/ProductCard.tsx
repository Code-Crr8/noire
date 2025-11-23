'use client';

import Image from 'next/image';
import { Card, CardContent } from "@/components/ui/card";
import { useState } from 'react';
import Link from 'next/link';

export interface ProductTeaser {
  id: number;
  name: string;
  slug: string;
  // Support all formats from your API
  thumbnail_avif?: string | null; 
  thumbnail?: string | null;
  pictureUrl?: string | null;
  categories: {
    title: string;
  }[];
  price: number;
  thumbhash?: string | null; // Added this so it can be part of the data object
}

interface ProductCardProps {
  product?: ProductTeaser;
  thumbhashUrl?: string;
  isLoading?: boolean;
}

export function ProductCard({ product, thumbhashUrl, isLoading = false }: ProductCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  
  const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
  
  // Logic: 1. AVIF -> 2. WebP -> 3. Original
  const imagePath = product?.thumbnail_avif || product?.thumbnail || product?.pictureUrl;

  // Handle both local and S3 URLs
  const imageUrl = imagePath 
    ? (imagePath.startsWith('http') 
        ? imagePath  
        : new URL(imagePath, backendOrigin).href) 
    : '';

  // Safe values for skeletons
  const title = product?.name || 'Chargement...';
  const category = product?.categories?.[0]?.title || 'Categorie';
  const price = product?.price ? `€${product.price.toFixed(2)}` : '€00.00';

  return (
    <Link 
      href={`/products/${product?.slug || '#'}`} 
      className={isLoading ? 'pointer-events-none cursor-default' : ''}
    >
      <Card className="overflow-hidden h-full hover:shadow-lg transition-all duration-300 group">
        <CardContent className="p-0">
          <div className="relative h-48 w-full bg-gray-100 overflow-hidden">
            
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
                  transition: 'opacity 0.4s ease-in-out',
                }}
              />
            )}
            
            {/* 2. Actual Image */}
            {product && imageUrl && (
              <Image
                src={imageUrl}
                alt={product.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                className={`object-cover transition-transform duration-500 group-hover:scale-105 ${
                  imageLoaded ? 'opacity-100' : 'opacity-0'
                }`}
                onLoad={() => setImageLoaded(true)}
              />
            )}
          </div>
          
          <div className="p-4">
            {/* 3. Skeleton / Content Logic */}
            <div style={{ 
              filter: isLoading || !product ? 'blur(4px)' : 'none',
              opacity: isLoading || !product ? 0.6 : 1,
              transition: 'all 0.3s ease-in-out',
              pointerEvents: isLoading ? 'none' : 'auto'
            }}>
              <h3 className="text-lg font-bold line-clamp-2 min-h-[3.5rem] leading-tight">
                {title}
              </h3>
              <p className="text-sm text-gray-500 mt-1">
                {category}
              </p>
              <div className="flex items-center justify-between mt-3">
                <p className="text-lg font-bold text-primary">
                  {price}
                </p>
                {/* Optional: Add to cart icon here later */}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}