"use client";

import React, { useState, useEffect } from "react";
import { useFilters } from '@/providers/FilterProvider';

interface ProductFilterBlockProps {
  showPriceFilter?: boolean;
  showBrandFilter?: boolean;
  showCategoryFilter?: boolean;
  showTagFilter?: boolean;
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
}: ProductFilterBlockProps) {
  const { filters, setFilters } = useFilters();
  
  const [priceRange, setPriceRange] = useState(filters.price?.[1] || 100);
  const [selectedBrand, setSelectedBrand] = useState(filters.brand || '');
  const [selectedCategory, setSelectedCategory] = useState(filters.category || '');
  const [selectedTag, setSelectedTag] = useState(filters.tag || '');

  const [brandOptions, setBrandOptions] = useState<FilterOption[]>([]);
  const [categoryOptions, setCategoryOptions] = useState<FilterOption[]>([]);
  const [tagOptions, setTagOptions] = useState<FilterOption[]>([]);

  useEffect(() => {
    const fetchFilterOptions = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
        
        // No API Key header to avoid CORS errors on standard endpoints
        const fetchConfig: RequestInit = {
          headers: { 'Content-Type': 'application/json' },
          cache: 'no-store',
        };

        // 1. Brands
        const brandsRes = await fetch(`${baseUrl}/api/brands?limit=100`, fetchConfig);
        if (brandsRes.ok) {
          const data = await brandsRes.json();
          if (data.docs) {
            setBrandOptions(data.docs.map((b: any) => ({
              label: b.name || b.title || `Brand ${b.id}`,
              value: b.slug || b.id 
            })));
          }
        }

        // 2. Categories
        const catsRes = await fetch(`${baseUrl}/api/categories?limit=100`, fetchConfig);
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

        // 3. Tags
        const tagsRes = await fetch(`${baseUrl}/api/tags?limit=100`, fetchConfig);
        if (tagsRes.ok) {
          const data = await tagsRes.json();
          if (data.docs) {
             setTagOptions(data.docs.map((t: any) => ({
               label: t.name || `Tag ${t.id}`, 
               value: t.slug || t.id 
             })));
          }
        }

      } catch (error) {
        console.error('Error fetching filters:', error);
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

  // Toggle logic for Pills
  const handleTagToggle = (value: string | number) => {
    if (selectedTag === value) {
      setSelectedTag(''); // Deselect if already active
    } else {
      setSelectedTag(value.toString()); // Select new
    }
  };

  const inputStyle = { 
    borderColor: 'var(--outline)', 
    backgroundColor: 'var(--surface)', 
    color: 'var(--on-surface)' 
  };

  return (
    <aside className="w-full h-fit sticky top-4">
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200" style={{ backgroundColor: 'var(--surface)' }}>
          <h3 className="font-semibold text-lg" style={{ color: 'var(--on-surface)' }}>
            Filters
          </h3>
        </div>

        <div className="p-6 space-y-6">
          {/* Price */}
          {showPriceFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                Prijs: €0 - €{priceRange}
              </label>
              <input 
                type="range" 
                min={0} 
                max={100} 
                value={priceRange}
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full h-2 rounded-lg appearance-none cursor-pointer"
                style={{
                  background: `linear-gradient(to right, var(--primary) 0%, var(--primary) ${priceRange}%, var(--surface-variant) ${priceRange}%, var(--surface-variant) 100%)`
                }}
              />
            </div>
          )}

          {/* Brands */}
          {showBrandFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                Merk
              </label>
              <select 
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border transition-colors focus:outline-none focus:ring-2"
                style={inputStyle}
              >
                <option value="">Alle merken</option>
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
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                Categorie
              </label>
              <select 
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border transition-colors focus:outline-none focus:ring-2"
                style={inputStyle}
              >
                <option value="">Alle categorieën</option>
                {categoryOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Tags (PILLS) */}
          {showTagFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                Tags
              </label>
              
              <div className="flex flex-wrap gap-2">
                {tagOptions.length === 0 && <span className="text-xs text-gray-400">Loading...</span>}
                
                {tagOptions.map((opt) => {
                  const isSelected = selectedTag === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => handleTagToggle(opt.value)}
                      className="px-3 py-1.5 text-xs font-medium rounded-full border transition-all duration-200 ease-in-out"
                      style={{
                        backgroundColor: isSelected ? 'var(--primary)' : 'transparent',
                        color: isSelected ? 'var(--on-primary)' : 'var(--on-surface)',
                        borderColor: isSelected ? 'var(--primary)' : 'var(--outline)',
                      }}
                      onMouseEnter={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.borderColor = 'var(--primary)';
                          e.currentTarget.style.color = 'var(--primary)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (!isSelected) {
                          e.currentTarget.style.borderColor = 'var(--outline)';
                          e.currentTarget.style.color = 'var(--on-surface)';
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
              className="w-full py-2.5 px-4 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
              style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
            >
              Toepassen
            </button>

            <button
              onClick={handleResetFilters}
              className="w-full py-2.5 px-4 rounded-lg font-medium transition-colors border"
              style={{ borderColor: 'var(--outline)', color: 'var(--primary)', backgroundColor: 'transparent' }}
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}