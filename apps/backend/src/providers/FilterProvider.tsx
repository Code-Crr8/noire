'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface Filters {
  brands: string[];
  categories: string[];
  tags: string[];
  minPrice?: number;
  maxPrice?: number;
}

interface FilterContextType {
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

export function FilterProvider({ children }: { children: ReactNode }) {
  const [filters, setFilters] = useState<Filters>({
    brands: [],
    categories: [],
    tags: [],
    minPrice: undefined,
    maxPrice: undefined,
  });

  return (
    <FilterContext.Provider value={{ filters, setFilters }}>
      {children}
    </FilterContext.Provider>
  );
}

export function useFilters() {
  const context = useContext(FilterContext);
  if (context === undefined) {
    throw new Error('useFilters must be used within a FilterProvider');
  }
  return context;
}