'use client';

import Image from 'next/image';
import { Card, CardContent } from "@/components/ui/card";
import { useState } from 'react';

interface ProductTeaser {
  id: number;
  name: string;
  slug: string;
  thumbnail_avif: string;
  categories: {
    title: string;
  }[];
  price: number;
}

interface ProductCardProps {
  product?: ProductTeaser;
  thumbhashUrl?: string;
  isLoading?: boolean;
}

export function ProductCard({ product, thumbhashUrl, isLoading = false }: ProductCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  
  const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
  
  // Handle both local and S3 URLs
  const imageUrl = product?.thumbnail_avif 
    ? (product.thumbnail_avif.startsWith('http') 
        ? product.thumbnail_avif  // Already a full URL (S3)
        : `${backendOrigin}${product.thumbnail_avif.startsWith('/') ? '' : '/'}${product.thumbnail_avif}`)  // Local path - avoid double slash
    : '';

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-0">
        <div className="relative h-48 w-full bg-gray-100">
          {/* Thumbhash placeholder - shown immediately */}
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
          
          {/* Actual image - only render when we have product data */}
          {product && imageUrl && (
            <Image
              src={imageUrl}
              alt={product.name}
              fill
              sizes="(max-width: 768px) 100vw, (max-width: 1200px) 33vw, 25vw"
              className="object-cover"
              onLoad={() => setImageLoaded(true)}
            />
          )}
        </div>
        
        <div className="p-4">
          <div style={{ 
            filter: isLoading || !product ? 'blur(4px)' : 'none',
            transition: 'filter 0.3s ease-in-out'
          }}>
            <h3 className="text-lg font-semibold line-clamp-2">
              {product?.name || 'Délicieux Fromage Artisanal'}
            </h3>
            <p className="text-sm text-gray-500">
              {product?.categories[0]?.title || 'Kaas & Zuivel'}
            </p>
            <p className="text-lg font-bold mt-2">
              €{product?.price.toFixed(2) || '12.99'}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}