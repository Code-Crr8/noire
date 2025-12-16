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
        {/* 
           👇 FIX 1: 'px-4' adds safety space on the far left and right ends of the slider 
           Combined with -ml-4, this helps, but the inner wrapper below is the real fix.
        */}
        <CarouselContent className=" py-10 ml-1.7 mr-3">
          {products.map((product, index) => {
            const thumbhashUrl = product.thumbhash 
              ? thumbHashToDataURL(Buffer.from(product.thumbhash, 'base64')) 
              : undefined;
            
            return (
              <CarouselItem key={product.id} className="pl-4 sm:basis-1/2 md:basis-1/3 lg:basis-1/4">
                {/* 
                   👇 FIX 2: Wrapper with 'p-1' (4px padding) 
                   This shrinks the card by 4px but ensures the shadow renders INSIDE the slide 
                   boundary, preventing it from being clipped by the overflow container.
                */}
                <div className="h-full p-1">
                  <ProductCard 
                    product={product} 
                    thumbhashUrl={thumbhashUrl}
                    isLoading={!product}
                    priority={index < 2}
                  />
                </div>
              </CarouselItem>
            );
          })}
        </CarouselContent>
        
        {/* Adjusted arrow positions slightly to not overlap the shadow zone */}
        <CarouselPrevious className="hidden sm:flex -left-12" />
        <CarouselNext className="hidden sm:flex -right-12" />
      </Carousel>
    </div>
  );
}