"use client";

import React, { useMemo } from "react";
import { useFilters } from "@/providers/FilterProvider";
import { useRouter, useSearchParams } from "next/navigation";

// Interface matching the structure from your JSON
interface Category {
  id: number;
  title: string;
  slug: string;
  [key: string]: any;
}

interface CategoryPillsBlockProps {
  headline?: string;
  categories?: Category[];
}

export function CategoryPillsBlock({
  headline,
  categories = [],
}: CategoryPillsBlockProps) {
  const { filters, setFilters } = useFilters();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Sort categories alphabetically by title
  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => a.title.localeCompare(b.title));
  }, [categories]);

  // Handle Click
  const handleCategoryClick = (slug: string) => {
    // Toggle logic
    const newValue = filters.category === slug ? '' : slug;
    
    setFilters({ 
      ...filters, 
      category: newValue 
    });

    // Update URL shallowly
    const params = new URLSearchParams(searchParams.toString());
    params.delete('page'); // Reset pagination
    
    if (newValue) {
      params.set('category', newValue);
    } else {
      params.delete('category');
    }

    router.push(`?${params.toString()}`, { scroll: false });
  };

  // --- STYLES (Driven by Backend Theme Variables) ---
  const pillBase = "whitespace-nowrap px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-200 ease-out select-none";
  
  const activeStyle = {
    backgroundColor: 'var(--primary)',
    color: 'var(--on-primary)',
    transform: 'translateY(-1px)',
    boxShadow: '0 4px 10px -2px rgba(0,0,0,0.15)'
  };
  
  const inactiveStyle = {
    backgroundColor: 'var(--surface-variant)', 
    color: 'var(--on-surface-variant)', 
  };

  return (
    <div className="w-full py-6">
      {headline && (
        // Removed 'font-serif' to inherit the Theme font (Inter)
        <h3 
          className="text-2xl font-bold mb-6 px-1" 
          style={{ color: 'var(--on-background)' }}
        >
          {headline}
        </h3>
      )}

      <div 
        className="flex flex-nowrap gap-3 overflow-x-auto pb-4 px-1 scrollbar-hide" 
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {/* "All" Button */}
        <button
          onClick={() => handleCategoryClick('')}
          className={pillBase}
          style={!filters.category ? activeStyle : inactiveStyle}
        >
          Alles
        </button>

        {/* Category Pills */}
        {sortedCategories.map((cat) => {
          const isActive = filters.category === cat.slug;
          return (
            <button
              key={cat.id}
              onClick={() => handleCategoryClick(cat.slug)}
              className={pillBase}
              style={isActive ? activeStyle : inactiveStyle}
              onMouseEnter={(e) => {
                if (!isActive) {
                  // Subtle darkening on hover using outline-variant
                  e.currentTarget.style.backgroundColor = 'var(--outline-variant)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = 'var(--surface-variant)';
                }
              }}
            >
              {cat.title}
            </button>
          );
        })}
      </div>
    </div>
  );
}