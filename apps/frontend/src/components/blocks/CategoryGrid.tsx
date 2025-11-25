'use client';

import { CategoryCard, CategoryTeaser } from './CategoryCard';
import { thumbHashToDataURL } from '../../lib/thumbhash-wrapper';

// The backend now provides a richer object, so we'll use a more descriptive interface.
// This should be compatible with the CategoryTeaser from CategoryCard.
export interface CategoryData {
  id: number;
  title: string;
  slug: string;
  thumbhash?: string | null;
  pictureUrl?: string | null;
  thumbnail?: string | null;
  thumbnail_avif?: string | null;
  // Add other fields from CategoryTeaser if the API provides them, like:
  subtitle?: string | null;
  shortDescription?: string | null;
}

interface CategoryGridProps {
  headline: string;
  categories: CategoryData[];
  gridColumns?: string | number;
}

export function CategoryGrid({ headline, categories = [], gridColumns = '4' }: CategoryGridProps) {

  // Handle string or number input for grid columns
  const cols = String(gridColumns);
  const gridColsClass = cols === '2' 
    ? 'grid-cols-2' 
    : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4';

  return (
    <div className="w-full py-8">
      {headline && <h2 className="text-3xl font-bold mb-6">{headline}</h2>}

      <div className={`grid ${gridColsClass} gap-4 sm:gap-6`}>
        {categories.map((category) => {
          
          const thumbhashUrl = category.thumbhash 
            ? thumbHashToDataURL(Buffer.from(category.thumbhash, 'base64')) 
            : undefined;
          
          // The category object from props is now the complete teaser.
          return (
            <CategoryCard 
              key={category.id}
              category={category as CategoryTeaser} // Cast it to the expected type for the card
              thumbhashUrl={thumbhashUrl}
              isLoading={!category}
            />
          );
        })}

        {categories.length === 0 && (
           <div className="col-span-full py-12 text-center bg-gray-50 rounded-lg">
             <p className="text-gray-500 text-lg">Geen categorieën gevonden.</p>
           </div>
        )}
      </div>
    </div>
  );
}