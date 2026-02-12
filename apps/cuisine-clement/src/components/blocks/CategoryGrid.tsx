'use client';
import { CategoryCard, CategoryTeaser } from './CategoryCard'; // Adjust path as needed
import { thumbHashToDataURL } from '../../lib/thumbhash-wrapper'; // Adjust path as needed

// 1. Add prop to interface
interface CategoryGridProps {
  headline: string;
  categories: any[];
  gridColumns?: string | number;
  basePageSlug?: string; // 👈 NEW PROP
}

export function CategoryGrid({ 
  headline, 
  categories = [], 
  gridColumns = '4',
  basePageSlug // 👈 DESTRUCTURE IT
}: CategoryGridProps) {

  const cols = String(gridColumns);
  const gridColsClass = cols === '2' ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4';

  return (
    <div className="w-full py-8">
      {headline && <h2 className="text-3xl font-bold mb-6">{headline}</h2>}

      <div className={`grid ${gridColsClass} gap-4 sm:gap-6`}>
        {categories.map((category) => {
          const thumbhashUrl = category.thumbhash 
            ? thumbHashToDataURL(Buffer.from(category.thumbhash, 'base64')) 
            : undefined;
          
          return (
            <CategoryCard 
              key={category.id}
              category={category}
              thumbhashUrl={thumbhashUrl}
              isLoading={!category}
              // 👇 PASS IT DOWN
              basePageSlug={basePageSlug}
            />
          );
        })}
      </div>
    </div>
  );
}