'use client';

import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { useSearchParams } from 'next/navigation'; // 👈 1. Import this

// 1. Define the shape of the active filters
interface FilterState {
  brand?: string;
  category?: string;
  tag?: string;
  price?: number[]; // [min, max]
}

// 2. Define the shape of the available options (data from server)
interface FilterOptions {
  brands: string[];
  categories: string[];
  tags: string[];
}

// 3. Define the Context Value
interface FilterContextType {
  filters: FilterState;
  setFilters: (filters: FilterState) => void;
  options: FilterOptions;
}

// 4. Define the Props
interface FilterProviderProps {
  children: ReactNode;
  brands: string[];
  categories: string[];
  tags: string[];
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export function FilterProvider({ 
  children, 
  brands = [], 
  categories = [], 
  tags = [] 
}: FilterProviderProps) {
  
  const [filters, setFilters] = useState<FilterState>({});
  const searchParams = useSearchParams(); // 👈 2. Get access to URL params

  // 3. 👇 SYNC URL TO STATE
  // This effect runs on page load AND whenever the URL changes (like clicking Back)
  useEffect(() => {
    const categoryParam = searchParams.get('category');
    const brandParam = searchParams.get('brand');
    const tagParam = searchParams.get('tag');
    
    // Construct the new filter state based purely on the URL
    const newFilters: FilterState = {};

    if (categoryParam) newFilters.category = categoryParam;
    if (brandParam) newFilters.brand = brandParam;
    if (tagParam) newFilters.tag = tagParam;

    // Optional: Add price parsing here if you pass price in URL later

    setFilters(newFilters);
  }, [searchParams]); // Re-run this logic when URL parameters change

  return (
    <FilterContext.Provider 
      value={{ 
        filters, 
        setFilters, 
        options: { brands, categories, tags } 
      }}
    >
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