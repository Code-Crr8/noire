"use client";

import React, { useState, useEffect } from "react";
import { useFilters } from '@/providers/FilterProvider';

interface ProductFilterBlockProps {
  showPriceFilter?: boolean;
  showBrandFilter?: boolean;
  showCategoryFilter?: boolean;
  showTagFilter?: boolean;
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
  const [tagInput, setTagInput] = useState(filters.tag || '');

  // Fetch available options from your API
  const [brands, setBrands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    // Fetch brands and categories from Payload CMS API
    const fetchFilterOptions = async () => {
      try {
        // Fetch unique brands from products
        const brandsRes = await fetch('/api/products?limit=1000');
        if (brandsRes.ok) {
          const brandsData = await brandsRes.json();
          const uniqueBrands = [...new Set(
            brandsData.docs
              ?.map((p: any) => p.brand)
              .filter((b: any) => b)
          )];
          setBrands(uniqueBrands as string[]);
        }

        // Fetch categories (subcategories if you have them)
        const categoriesRes = await fetch('/api/categories?limit=100');
        if (categoriesRes.ok) {
          const categoriesData = await categoriesRes.json();
          setCategories(categoriesData.docs?.map((c: any) => c.title || c.name) || []);
        }
      } catch (error) {
        console.error('Error fetching filter options:', error);
      }
    };

    fetchFilterOptions();
  }, []);

  const handleApplyFilters = () => {
    setFilters({
    brand: selectedBrand || undefined,
      category: selectedCategory || undefined,
      tag: tagInput || undefined,
      price: [0, priceRange],
    });
  };

  const handleResetFilters = () => {
    setPriceRange(100);
    setSelectedBrand('');
    setSelectedCategory('');
    setTagInput('');
    setFilters({
      brand: undefined,
      category: undefined,
      tag: undefined,
      price: [0, 100],
    });
  };

  return (
    <aside className="w-full h-fit sticky top-4">
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200" style={{ backgroundColor: 'var(--surface)' }}>
          <h3 className="font-semibold text-lg" style={{ color: 'var(--on-surface)' }}>
            Filters
          </h3>
        </div>

        {/* Filter Content */}
        <div className="p-6 space-y-6">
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

          {showBrandFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                Merk
              </label>
              <select 
                value={selectedBrand}
                onChange={(e) => setSelectedBrand(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border transition-colors focus:outline-none focus:ring-2"
                style={{
                  borderColor: 'var(--outline)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--on-surface)'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--outline)'}
              >
                <option value="">Alle merken</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
            </div>
          )}

          {showCategoryFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                Categorie
              </label>
              <select 
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border transition-colors focus:outline-none focus:ring-2"
                style={{
                  borderColor: 'var(--outline)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--on-surface)'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--outline)'}
              >
                <option value="">Alle categorieën</option>
                {categories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
          )}

          {showTagFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                Tags
              </label>
              <input 
                type="text" 
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border transition-colors focus:outline-none focus:ring-2" 
                placeholder="Zoek tags..."
                style={{
                  borderColor: 'var(--outline)',
                  backgroundColor: 'var(--surface)',
                  color: 'var(--on-surface)'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--primary)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--outline)'}
              />
            </div>
          )}

          {/* Apply Button */}
          <button
            onClick={handleApplyFilters}
            className="w-full py-2.5 px-4 rounded-lg font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--on-primary)',
            }}
            onMouseEnter={(e) => e.currentTarget.style.opacity = '0.9'}
            onMouseLeave={(e) => e.currentTarget.style.opacity = '1'}
          >
            Toepassen
          </button>

          {/* Reset Button */}
          <button
            onClick={handleResetFilters}
            className="w-full py-2.5 px-4 rounded-lg font-medium transition-colors border"
            style={{
              borderColor: 'var(--outline)',
              color: 'var(--primary)',
              backgroundColor: 'transparent'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--surface-variant)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            Reset
          </button>
        </div>
      </div>
    </aside>
  );
}