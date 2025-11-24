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
  
  // Ref to container for auto-scroll
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => a.title.localeCompare(b.title));
  }, [categories]);

  // UX Feature: Scroll active category into view on mount/update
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

  // --- STYLES ---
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
        <h3 
          className="text-2xl font-bold mb-6 px-1" 
          style={{ color: 'var(--on-background)' }}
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
          className={pillBase}
          style={!filters.category ? activeStyle : inactiveStyle}
          data-active={!filters.category} // Used for querySelector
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
              data-active={isActive} // Used for querySelector
              onMouseEnter={(e) => {
                if (!isActive) e.currentTarget.style.backgroundColor = 'var(--outline-variant)';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.backgroundColor = 'var(--surface-variant)';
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