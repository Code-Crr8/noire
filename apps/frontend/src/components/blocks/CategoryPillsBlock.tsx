"use client";

import React, { useMemo, useEffect, useRef } from "react";
import { useFilters } from "@/providers/FilterProvider";
import { useRouter, useSearchParams } from "next/navigation";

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
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => a.title.localeCompare(b.title));
  }, [categories]);

  useEffect(() => {
    if (filters.category && scrollContainerRef.current) {
      const activeBtn = scrollContainerRef.current.querySelector<HTMLButtonElement>(`button[data-active="true"]`);
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    }
  }, [filters.category]);

  const handleCategoryClick = (slug: string) => {
    const newValue = filters.category === slug ? '' : slug;
    setFilters({ ...filters, category: newValue });

    const params = new URLSearchParams(searchParams.toString());
    params.delete('page'); 
    
    if (newValue) params.set('category', newValue);
    else params.delete('category');

    router.push(`?${params.toString()}`, { scroll: false });
  };

  // --- MATERIAL DESIGN 3 STYLES ---
  
  // Active: Primary Container (Filled)
  const activeStyle = {
    backgroundColor: 'var(--md-sys-color-primary)',
    color: 'var(--md-sys-color-on-primary)',
    border: '1px solid transparent'
  };
  
  // Inactive: Surface Container High (Subtle background)
  // In Dark Mode, this is lighter than the background. In Light Mode, it's a soft grey.
  const inactiveStyle = {
    backgroundColor: 'var(--md-sys-color-surface-container-high)', 
    color: 'var(--md-sys-color-on-surface-variant)', 
    border: '1px solid var(--md-sys-color-outline-variant)' // Subtle border for definition
  };

  return (
    <div className="w-full py-6">
      {headline && (
        <h3 
          className="text-2xl font-bold mb-6 px-1" 
          style={{ color: 'var(--md-sys-color-on-surface)' }}
        >
          {headline}
        </h3>
      )}

      <div 
        ref={scrollContainerRef}
        className="flex flex-nowrap gap-3 overflow-x-auto pb-4 px-1 scrollbar-hide" 
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {/* "All" Button */}
        <button
          onClick={() => handleCategoryClick('')}
          className="whitespace-nowrap px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-200"
          style={!filters.category ? activeStyle : inactiveStyle}
          data-active={!filters.category}
          // Hover Logic for Inactive State
          onMouseEnter={(e) => {
            if (filters.category) { // If this button is NOT active
               e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-container-highest)';
            }
          }}
          onMouseLeave={(e) => {
            if (filters.category) {
               e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-container-high)';
            }
          }}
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
              className="whitespace-nowrap px-6 py-2.5 rounded-full text-sm font-medium transition-all duration-200"
              style={isActive ? activeStyle : inactiveStyle}
              data-active={isActive}
              onMouseEnter={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-container-highest)';
                }
              }}
              onMouseLeave={(e) => {
                if (!isActive) {
                  e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-container-high)';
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