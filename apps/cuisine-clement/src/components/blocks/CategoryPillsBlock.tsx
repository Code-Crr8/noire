"use client";

import React, { useMemo, useEffect, useRef } from "react";
import { useFilters } from "@/providers/FilterProvider";
import { useRouter } from "next/navigation";

interface Category {
  id: number;
  title: string;
  slug: string;
  [key: string]: any;
}

interface CategoryPillsBlockProps {
  headline?: string;
  categories?: Category[];
  basePageSlug?: string; // 👈 1. Receive the base slug (e.g. "catering")
}

export function CategoryPillsBlock({
  headline,
  categories = [],
  basePageSlug, // 👈 Destructure it
}: CategoryPillsBlockProps) {
  const { filters, setFilters } = useFilters();
  const router = useRouter();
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

  // 👇 2. UPDATED NAVIGATION LOGIC
  const handleCategoryClick = (slug: string) => {
    // Fallback if basePageSlug is missing
    const targetBase = basePageSlug || 'catering';

    // A. Clicking "Alles" (empty slug) -> Go to root /catering
    if (!slug) {
      setFilters({ ...filters, category: undefined }); // Optimistic update
      router.push(`/${targetBase}`);
      return;
    }

    // B. Clicking the ALREADY active category -> Deselect (Go to root /catering)
    if (filters.category === slug) {
      setFilters({ ...filters, category: undefined });
      router.push(`/${targetBase}`);
      return;
    }

    // C. Clicking a new Category -> Go to /catering/kaas
    setFilters({ ...filters, category: slug });
    router.push(`/${targetBase}/${slug}`);
  };

  // --- MATERIAL DESIGN 3 STYLES ---
  const activeStyle = {
    backgroundColor: 'var(--md-sys-color-primary)',
    color: 'var(--md-sys-color-on-primary)',
    border: '1px solid transparent'
  };
  
  const inactiveStyle = {
    backgroundColor: 'var(--md-sys-color-surface-container-high)', 
    color: 'var(--md-sys-color-on-surface-variant)', 
    border: '1px solid var(--md-sys-color-outline-variant)' 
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
          onMouseEnter={(e) => {
            if (filters.category) e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-container-highest)';
          }}
          onMouseLeave={(e) => {
            if (filters.category) e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-container-high)';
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
                if (!isActive) e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-container-highest)';
              }}
              onMouseLeave={(e) => {
                if (!isActive) e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-container-high)';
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