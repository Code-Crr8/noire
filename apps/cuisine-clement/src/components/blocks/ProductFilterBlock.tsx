"use client";

import React, { useState, useEffect } from "react";
import { useFilters } from '@/providers/FilterProvider';
import { ChevronDown, ChevronUp } from 'lucide-react';

interface ProductFilterBlockProps {
  showPriceFilter?: boolean;
  showBrandFilter?: boolean;
  showCategoryFilter?: boolean;
  showTagFilter?: boolean;
  labels?: {
    title?: string;
    price?: string;
    brand?: string;
    brandPlaceholder?: string;
    category?: string;
    categoryPlaceholder?: string;
    tags?: string;
    tagsPlaceholder?: string;
    apply?: string;
    reset?: string;
  };
}

interface FilterOption {
  label: string;
  value: string | number;
}

export function ProductFilterBlock({
  showPriceFilter = true,
  showBrandFilter = true,
  showCategoryFilter = true,
  showTagFilter = true,
  labels,
}: ProductFilterBlockProps) {
  const { filters, setFilters } = useFilters();
  
  // Setup Labels
  const t = {
    title: labels?.title || 'Filters',
    price: labels?.price || 'Price',
    brand: labels?.brand || 'Brand',
    brandPlaceholder: labels?.brandPlaceholder || 'All Brands',
    category: labels?.category || 'Category',
    categoryPlaceholder: labels?.categoryPlaceholder || 'All Categories',
    tags: labels?.tags || 'Tags',
    apply: labels?.apply || 'Apply',
    reset: labels?.reset || 'Reset',
  };

  const [priceRange, setPriceRange] = useState(filters.price?.[1] || 100);
  const [selectedBrand, setSelectedBrand] = useState(filters.brand || '');
  const [selectedCategory, setSelectedCategory] = useState(filters.category || '');
  const [selectedTag, setSelectedTag] = useState(filters.tag || '');

  const [brandOptions, setBrandOptions] = useState<FilterOption[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<FilterOption[]>([]);
  const [tagOptions, setTagOptions] = useState<FilterOption[]>([]);
  const [loadingTags, setLoadingTags] = useState(true); 

  // Mobile collapse state
  const [isExpanded, setIsExpanded] = useState(false);

  // --- DATA FETCHING (Same as before) ---
  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const fetchConfig: RequestInit = {
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
        };

        setLoadingTags(true);

        const [brandsRes, catsRes, tagsRes] = await Promise.all([
            fetch(`/api/brands?limit=100`, fetchConfig),
            fetch(`/api/categories?limit=100`, fetchConfig),
            fetch(`/api/tags?limit=100`, fetchConfig)
        ]);

        if (brandsRes.ok) {
          const data = await brandsRes.json();
          if (data.docs) {
            setBrandOptions(data.docs.map((b: any) => ({
              label: b.name || b.title || `Brand ${b.id}`,
              value: b.slug || b.id 
            })));
          }
        }

        if (catsRes.ok) {
          const data = await catsRes.json();
          if (data.docs) {
             const opts = data.docs.map((c: any) => ({
               label: c.title || c.name || `Category ${c.id}`, 
               value: c.slug || c.id 
             }));
             opts.sort((a: any, b: any) => a.label.localeCompare(b.label));
             setCategoryOptions(opts);
          }
        }

        if (tagsRes.ok) {
          const data = await tagsRes.json();
          if (data.docs) {
             setTagOptions(data.docs.map((t: any) => ({
               label: t.name || `Tag ${t.id}`, 
               value: t.slug || t.id 
             })));
          }
        }

        setLoadingTags(false);

      } catch (error) {
        console.error('Error fetching filters:', error);
        setLoadingTags(false);
      }
    };

    fetchFilterOptions();
  }, []);

  const handleApplyFilters = () => {
    setFilters({
      ...filters,
      brand: selectedBrand || undefined,
      category: selectedCategory || undefined,
      tag: selectedTag || undefined,
      price: [0, priceRange],
    });
    setIsExpanded(false);
  };

  const handleResetFilters = () => {
    setPriceRange(100);
    setSelectedBrand('');
    setSelectedCategory('');
    setSelectedTag('');
    setFilters({
      brand: undefined,
      category: undefined,
      tag: undefined,
      price: [0, 100],
    });
  };

  const handleTagToggle = (value: string | number) => {
    if (selectedTag === value) {
      setSelectedTag(''); 
    } else {
      setSelectedTag(value.toString()); 
    }
  };

  // Shared Styles for M3 Inputs
  const inputStyle = { 
    borderColor: 'var(--md-sys-color-outline)', 
    backgroundColor: 'var(--md-sys-color-surface)', 
    color: 'var(--md-sys-color-on-surface)' 
  };

  return (
    <aside className="w-full lg:h-fit lg:sticky lg:top-24 relative z-10">
      
      {/* 
         M3 CONTAINER 
         - bg-surface-container-low: Distinction from main background
         - border-outline-variant: Subtle border
      */}
      <div 
        className="rounded-xl overflow-hidden shadow-sm transition-colors duration-300"
        style={{ 
          backgroundColor: 'var(--md-sys-color-surface-container-low)',
          border: '1px solid var(--md-sys-color-outline-variant)'
        }}
      >
        
        {/* Title Bar */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full px-6 py-4 border-b flex items-center justify-between lg:cursor-default transition-colors duration-300"
          style={{ 
            backgroundColor: 'var(--md-sys-color-surface-container)', 
            borderColor: 'var(--md-sys-color-outline-variant)',
            color: 'var(--md-sys-color-on-surface)'
          }}
        >
          <h3 className="font-semibold text-lg">
            {t.title}
          </h3>
          <span className="lg:hidden">
            {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
          </span>
        </button>

        {/* Collapsible Content */}
        <div className={`${isExpanded ? 'block' : 'hidden'} lg:block p-6 space-y-6`}>
          
          {/* Price */}
          {showPriceFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                {t.price}: €0 - €{priceRange}
              </label>
              <input 
                type="range" 
                min={0} 
                max={100} 
                value={priceRange}
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                style={{
                  // Gradient uses Primary for active, Surface Variant for inactive
                  background: `linear-gradient(to right, var(--md-sys-color-primary) 0%, var(--md-sys-color-primary) ${priceRange}%, var(--md-sys-color-surface-variant) ${priceRange}%, var(--md-sys-color-surface-variant) 100%)`
                }}
              />
            </div>
          )}

          {/* Brands */}
          {showBrandFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                {t.brand}
              </label>
              <select 
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]"
                style={inputStyle}
              >
                <option value="">{t.brandPlaceholder}</option>
                {brandOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Categories */}
          {showCategoryFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                {t.category}
              </label>
              <select 
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border transition-colors focus:outline-none focus:ring-2 focus:ring-[var(--md-sys-color-primary)]"
                style={inputStyle}
              >
                <option value="">{t.categoryPlaceholder}</option>
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Tags */}
          {showTagFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                {t.tags}
              </label>
              
              <div className="flex flex-wrap gap-2">
                
                {/* Skeleton Pills */}
                {(loadingTags || tagOptions.length === 0) && (
                  <>
                    {[...Array(5)].map((_, i) => (
                      <div
                        key={i}
                        className="px-3 py-1.5 text-xs font-medium rounded-full select-none animate-pulse"
                        style={{
                          backgroundColor: 'var(--md-sys-color-surface-variant)',
                          color: 'transparent', 
                          opacity: 0.5
                        }}
                      >
                         Tag Placeholder
                      </div>
                    ))}
                  </>
                )}

                {/* Real Tags */}
                {!loadingTags && tagOptions.map((opt) => {
                  const isSelected = selectedTag === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleTagToggle(opt.value)}
                      className="px-3 py-1.5 text-xs font-medium rounded-full transition-all duration-200 ease-in-out select-none"
                      style={{
                        backgroundColor: isSelected ? 'var(--md-sys-color-primary)' : 'var(--md-sys-color-surface-variant)',
                        color: isSelected ? 'var(--md-sys-color-on-primary)' : 'var(--md-sys-color-on-surface-variant)',
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.backgroundColor = 'var(--md-sys-color-outline-variant)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.backgroundColor = 'var(--md-sys-color-surface-variant)';
                        }
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex gap-2 flex-col mt-4">
            <button
              onClick={handleApplyFilters}
              className="w-full py-2.5 px-4 rounded-full font-medium transition-opacity hover:opacity-90"
              style={{ backgroundColor: 'var(--md-sys-color-primary)', color: 'var(--md-sys-color-on-primary)' }}
            >
              {t.apply}
            </button>

            <button
              onClick={handleResetFilters}
              className="w-full py-2.5 px-4 rounded-full font-medium transition-colors border"
              style={{ 
                borderColor: 'var(--md-sys-color-outline)', 
                color: 'var(--md-sys-color-primary)', 
                backgroundColor: 'transparent' 
              }}
            >
              {t.reset}
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}