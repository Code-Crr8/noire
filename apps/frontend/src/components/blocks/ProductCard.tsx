'use client';

import Image from 'next/image';
import { Card, CardContent } from "@/components/ui/card";
import { useEffect, useState } from 'react';
import Link from 'next/link';

export interface ProductTeaser {
  id: number;
  name: string;
  slug: string;
  thumbnail_avif?: string | null; 
  thumbnail?: string | null;
  pictureUrl?: string | null;
  categories: {
    title: string;
  }[];
  price: number;
  thumbhash?: string | null; 
}

interface ProductCardProps {
  product?: ProductTeaser;
  thumbhashUrl?: string;
  isLoading?: boolean;
  priority?: boolean; // <--- 1. Interface is correct
}

export function ProductCard({ 
  product, 
  thumbhashUrl, 
  isLoading = false, 
  priority = false // <--- 2. Add default value here
}: ProductCardProps) {
  const [imageLoaded, setImageLoaded] = useState(false);
  
  const backendOrigin = process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3000';
  
  const imagePath = product?.thumbnail_avif || product?.thumbnail || product?.pictureUrl;

  const imageUrl = imagePath 
    ? (imagePath.startsWith('http') 
        ? imagePath  
        : new URL(imagePath, backendOrigin).href) 
    : '';

  // Reset image loaded state if the image URL changes.
  useEffect(() => {
    setImageLoaded(false);
  }, [imageUrl]);

  const title = product?.name || 'Nocturne';
  const category = product?.categories?.[0]?.title || 'Wijn';
  const price = product?.price ? `€${product.price.toFixed(2)}` : '€12.30';

  return (
    <Link 
      href={`/products/${product?.slug || '#'}`} 
      className={isLoading ? 'pointer-events-none cursor-default' : ''}
    >
      <Card className="overflow-hidden h-full hover:shadow-lg transition-all duration-300 group">
        <CardContent className="p-0">
          <div className="relative h-48 w-full bg-gray-100 overflow-hidden">
            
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
            
            {product && imageUrl && (
              <Image
                src={imageUrl}
                alt={product.name}
                fill
                // 3. PASS THE PRIORITY PROP HERE
                priority={priority} 
                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
                className={`object-cover transition-transform duration-500 group-hover:scale-105 ${
                  imageLoaded ? 'opacity-100' : 'opacity-0'
                }`}
                onLoad={() => setImageLoaded(true)}
              />
            )}
          </div>
          
          <div className="p-4">
            <div style={{ 
              filter: (isLoading || !product) || (!!imageUrl && !imageLoaded) ? 'blur(4px)' : 'none',
              opacity: (isLoading || !product) || (!!imageUrl && !imageLoaded) ? 0.6 : 1,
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
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}