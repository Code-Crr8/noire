'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

// --- Interfaces ---
interface FilterState {
  brand?: string;
  category?: string;
  tag?: string;
  price?: number[];
}

interface FilterOptions {
  brands: string[];
  categories: string[];
  tags: string[];
}

interface FilterContextType {
  filters: FilterState;
  setFilters: (filters: FilterState) => void;
  options: FilterOptions;
}

interface FilterProviderProps {
  children: ReactNode;
  brands?: string[];
  categories?: string[];
  tags?: string[];
  // 👇 1. ADD THIS PROP
  initialCategory?: string; 
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

// --- 1. UPDATED LISTENER COMPONENT ---
// It now accepts initialCategory to use as a fallback if query params are missing
function FilterURLListener({ initialCategory }: { initialCategory?: string }) {
  const searchParams = useSearchParams();
  const { setFilters } = useFilters();

  useEffect(() => {
    const categoryParam = searchParams.get('category');
    const brandParam = searchParams.get('brand');
    const tagParam = searchParams.get('tag');

    const newFilters: FilterState = {};

    // 👇 2. PRIORITY LOGIC
    // Priority 1: Query Param (?category=wine) - User clicked a filter
    // Priority 2: Initial Prop (path /catering/wine) - User landed on category page
    if (categoryParam) {
      newFilters.category = categoryParam;
    } else if (initialCategory) {
      newFilters.category = initialCategory;
    }

    if (brandParam) newFilters.brand = brandParam;
    if (tagParam) newFilters.tag = tagParam;

    setFilters(newFilters);
  }, [searchParams, setFilters, initialCategory]);

  return null;
}

// --- 2. MAIN PROVIDER ---
export function FilterProvider({ 
  children, 
  brands = [], 
  categories = [], 
  tags = [],
  initialCategory // 👇 Destructure this
}: FilterProviderProps) {
  
  // 👇 3. Initialize State
  // Start with the category immediately so there is no flicker on first render
  const [filters, setFilters] = useState<FilterState>({
    category: initialCategory
  });

  return (
    <FilterContext.Provider 
      value={{ 
        filters, 
        setFilters, 
        options: { brands, categories, tags } 
      }}
    >
      <Suspense fallback={null}>
        {/* 👇 Pass it to the listener */}
        <FilterURLListener initialCategory={initialCategory} />
      </Suspense>
      
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const context = useContext(FilterContext);
  if (!context) {
    throw new Error('useFilters must be used within a FilterProvider');
  }
  return context;
}