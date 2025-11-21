'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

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

// 3. Define the Context Value (what components can use)
interface FilterContextType {
  filters: FilterState;
  setFilters: (filters: FilterState) => void;
  options: FilterOptions; // <--- Add this
}

// 4. Define the Props for the Provider Component
interface FilterProviderProps {
  children: ReactNode;
  brands: string[];     // <--- Add this
  categories: string[]; // <--- Add this
  tags: string[];       // <--- Add this
}

const FilterContext = createContext<FilterContextType | undefined>(undefined);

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
        options: { brands, categories, tags } // <--- Pass data to context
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