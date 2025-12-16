'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

// --- Interfaces (Same as before) ---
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
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

// --- 1. NEW COMPONENT: The "Listener" ---
// This component isolates the useSearchParams hook.
// It will be wrapped in Suspense so it doesn't break static pages (like 404).
function FilterURLListener() {
  const searchParams = useSearchParams();
  const { setFilters } = useFilters();

  useEffect(() => {
    const categoryParam = searchParams.get('category');
    const brandParam = searchParams.get('brand');
    const tagParam = searchParams.get('tag');

    // Only update if params exist, otherwise keep existing state or reset based on logic
    // For now, let's sync strictly to URL
    const newFilters: FilterState = {};
    if (categoryParam) newFilters.category = categoryParam;
    if (brandParam) newFilters.brand = brandParam;
    if (tagParam) newFilters.tag = tagParam;

    setFilters(newFilters);
  }, [searchParams, setFilters]);

  return null; // This component renders nothing visually
}

// --- 2. MAIN PROVIDER ---
export function FilterProvider({ 
  children, 
  brands = [], 
  categories = [], 
  tags = [] 
}: FilterProviderProps) {
  
  const [filters, setFilters] = useState<FilterState>({});

  return (
    <FilterContext.Provider 
      value={{ 
        filters, 
        setFilters, 
        options: { brands, categories, tags } 
      }}
    >
      {/* 
         👇 CRITICAL FIX: 
         Wrap the component that uses useSearchParams in Suspense.
         fallback={null} means "don't show a loading spinner, just show nothing while parsing URL"
      */}
      <Suspense fallback={null}>
        <FilterURLListener />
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