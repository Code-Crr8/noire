'use client';

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { thumbHashToDataURL } from '../../lib/thumbhash-wrapper';
import { ProductCard, ProductTeaser } from './ProductCard';

interface ProductCarouselProps {
  headline: string;
  products: ProductTeaser[];
}

export function ProductCarousel({ headline, products = [] }: ProductCarouselProps) {
  return (
    <div className="w-full py-8">
      <h2 className="text-3xl font-bold mb-6">{headline}</h2>
      <Carousel
        opts={{ align: "start", loop: products.length > 4 }}
        className="w-full"
      >
        <CarouselContent>
          {products.map((product, index) => {
            const thumbhashUrl = product.thumbhash 
              ? thumbHashToDataURL(Buffer.from(product.thumbhash, 'base64')) 
              : undefined;
            
            return (
              <CarouselItem key={product.id} className="sm:basis-1/2 md:basis-1/3 lg:basis-1/4">
                <ProductCard 
                  product={product} 
                  thumbhashUrl={thumbhashUrl}
                  isLoading={!product}
                  priority={index < 2}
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