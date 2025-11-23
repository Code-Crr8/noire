'use client';

import { useEffect, useState } from 'react';
import { CategoryCard, CategoryTeaser } from './CategoryCard';
import { thumbHashToDataURL } from '../../lib/thumbhash-wrapper'; // Check your path to thumbhash-wrapper

interface CategoryInput {
  id: number;
  thumbhash?: string | null;
}

interface CategoryGridProps {
  headline: string;
  categories: CategoryInput[]; 
  gridColumns?: string | number; // API might send "4" (string) or 4 (number)
}

export function CategoryGrid({ headline, categories, gridColumns = '4' }: CategoryGridProps) {
  const [categoryTeasers, setCategoryTeasers] = useState<CategoryTeaser[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Fetch data on mount
  useEffect(() => {
    async function fetchTeasers() {
      try {
        // Filter out invalid items just in case
        const validCategories = categories.filter(c => c && c.id);
        const ids = validCategories.map(c => c.id).join(',');
        
        if (!ids) return;

        const apiUrl = new URL(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000');
        
        // Call your API endpoint
        const response = await fetch(`${apiUrl.origin}/api/store/category-by-id-teaser?ids=${ids}`, {
          headers: {
            'Accept': 'application/json',
            'NEXT_PUBLIC_API_KEY': process.env.NEXT_PUBLIC_API_KEY || '',
          },
          next: { revalidate: 60 }
        });

        if (!response.ok) throw new Error('Failed to fetch category teasers');
        const data = await response.json();
        setCategoryTeasers(data);
      } catch (err) {
        console.error(err);
        if (err instanceof Error) {
          setError(err.message);
        } else {
          setError('Unknown error');
        }
      }
    }

    if (categories && categories.length > 0) {
      fetchTeasers();
    }
  }, [categories]);

  // Handle string or number input for grid columns
  const cols = String(gridColumns);
  const gridColsClass = cols === '2' 
    ? 'grid-cols-2' 
    : 'grid-cols-2 md:grid-cols-4';

  return (
    <div className="w-full py-8">
      <h2 className="text-3xl font-bold mb-6">{headline}</h2>
      
      {error && <div className="text-red-500 mb-4">Error: {error}</div>}

      <div className={`grid ${gridColsClass} gap-4`}>
        {/* Map over the INPUT props (IDs) to render immediately */}
        {categories.map((catInput) => {
          
          // 1. Generate Thumbhash immediately
          const thumbhashUrl = catInput.thumbhash 
            ? thumbHashToDataURL(Buffer.from(catInput.thumbhash, 'base64')) 
            : undefined;
          
          // 2. Find loaded data if available
          const teaser = categoryTeasers.find(t => t.id === catInput.id);
          
          // 3. Render Card
          return (
            <CategoryCard 
              key={catInput.id}
              category={teaser}
              thumbhashUrl={thumbhashUrl}
              isLoading={!teaser}
            />
          );
        })}
      </div>
    </div>
  );
}