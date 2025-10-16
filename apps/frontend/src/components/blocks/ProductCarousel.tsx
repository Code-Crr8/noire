'use client';

import Image from 'next/image'
import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { thumbHashToDataURL } from '../../lib/thumbhash-wrapper';
import { useEffect, useState } from 'react';
import { ProductCard } from './ProductCard';

interface ProductTeaser {
  id: number;
  name: string;
  slug: string;
  thumbnail_avif: string;
  categories: { title: string }[];
  price: number;
}

interface Product {
  id: number;
  thumbhash: string | null;
}

interface ProductCarouselProps {
  headline: string;
  products: Product[];
}

export function ProductCarousel({ headline, products }: ProductCarouselProps) {
  const [productTeasers, setProductTeasers] = useState<ProductTeaser[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchTeasers() {
      try {
        const ids = products.map(p => p.id).join(',');
        const response = await fetch(`http://localhost:3000/api/products-by-id-teaser?ids=${ids}`, {
          headers: {
            'Accept': 'image/webp,image/apng,*/*;q=0.8',
            'x-api-key': '2ZQVks4WZ7j0QjIT7VGa2b71f6RTSdzoMPFkryK09ispeMcO',
            'Host': 'localhost:3000'
          },
          next: { revalidate: 60 }
        });
        if (!response.ok) throw new Error('Failed to fetch product teasers');
        const data = await response.json();
        setProductTeasers(data);
      } catch (err) {
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Unknown error');
        }
      }
    }
    if (products.length > 0) fetchTeasers();
  }, [products]);

  return (
    <div className="w-full">
      <h2 className="text-3xl font-bold mb-6">{headline}</h2>
      {error && <div className="text-red-500">Error: {error}</div>}
      <Carousel
        opts={{ align: "start", loop: true }}
        className="w-full"
      >
        <CarouselContent>
          {products.map((product) => {
            const thumbhashUrl = product.thumbhash 
              ? thumbHashToDataURL(Buffer.from(product.thumbhash, 'base64')) 
              : undefined;
            
            const teaser = productTeasers.find(t => t.id === product.id);
            
            return (
              <CarouselItem key={product.id} className="md:basis-1/3 lg:basis-1/4">
                <ProductCard 
                  product={teaser} 
                  thumbhashUrl={thumbhashUrl}
                  isLoading={!teaser}
                />
              </CarouselItem>
            );
          })}
        </CarouselContent>
        <CarouselPrevious className="hidden sm:flex" />
        <CarouselNext className="hidden sm:flex" />
      </Carousel>
    </div>
  );
}