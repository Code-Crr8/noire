"use client";

import React, { useState, useEffect } from "react";
import { useFilters } from '@/providers/FilterProvider';

interface FilterLabels {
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
}

interface ProductFilterBlockProps {
  showPriceFilter?: boolean;
  showBrandFilter?: boolean;
  showCategoryFilter?: boolean;
  showTagFilter?: boolean;
  labels?: FilterLabels; // Added labels prop
}

export function ProductFilterBlock({
  showPriceFilter = true,
  showBrandFilter = true,
  showCategoryFilter = true,
  showTagFilter = true,
  labels, // Receive the prop
}: ProductFilterBlockProps) {
  const { filters, setFilters } = useFilters();
  
  // Create a safe labels object with defaults (fallbacks to Dutch if API data is missing)
  const t = {
    title: labels?.title || 'Filters',
    price: labels?.price || 'Prijs',
    brand: labels?.brand || 'Merk',
    brandPlaceholder: labels?.brandPlaceholder || 'Alle merken',
    category: labels?.category || 'Categorie',
    categoryPlaceholder: labels?.categoryPlaceholder || 'Alle categorieën',
    tags: labels?.tags || 'Tags',
    tagsPlaceholder: labels?.tagsPlaceholder || 'Zoek tags...',
    apply: labels?.apply || 'Toepassen',
    reset: labels?.reset || 'Reset',
  };

  const [priceRange, setPriceRange] = useState(filters.maxPrice || 100);
  const [selectedBrand, setSelectedBrand] = useState(filters.brands[0] || '');
  const [selectedCategory, setSelectedCategory] = useState(filters.categories[0] || '');
  const [tagInput, setTagInput] = useState('');

  // Fetch available options from your API
  const [brands, setBrands] = useState<string[]>([]);
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    // Fetch brands and categories from your API
    const fetchFilterOptions = async () => {
      try {
        const baseUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:3000';
        
        // Fetch brands
        const brandsRes = await fetch(`${baseUrl}/api/brands`);
        if (brandsRes.ok) {
          const brandsData = await brandsRes.json();
          setBrands(brandsData.docs?.map((b: any) => b.name) || []);
        }

        // Fetch categories
        const categoriesRes = await fetch(`${baseUrl}/api/categories`);
        if (categoriesRes.ok) {
          const categoriesData = await categoriesRes.json();
          setCategories(categoriesData.docs?.map((c: any) => c.name) || []);
        }
      } catch (error) {
        console.error('Error fetching filter options:', error);
      }
    };

    fetchFilterOptions();
  }, []);

  const handleApplyFilters = () => {
    setFilters({
      brands: selectedBrand ? [selectedBrand] : [],
      categories: selectedCategory ? [selectedCategory] : [],
      tags: tagInput ? [tagInput] : [],
      maxPrice: priceRange,
      minPrice: 0,
    });
  };

  const handleResetFilters = () => {
    setPriceRange(100);
    setSelectedBrand('');
    setSelectedCategory('');
    setTagInput('');
    setFilters({
      brands: [],
      categories: [],
      tags: [],
      maxPrice: undefined,
      minPrice: undefined,
    });
  };

  return (
    <aside className="w-full h-fit sticky top-4">
      <div className="rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200" style={{ backgroundColor: 'var(--surface)' }}>
          <h3 className="font-semibold text-lg" style={{ color: 'var(--on-surface)' }}>
            {t.title}
          </h3>
        </div>

        {/* Filter Content */}
        <div className="p-6 space-y-6">
          {showPriceFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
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
                  background: `linear-gradient(to right, var(--primary) 0%, var(--primary) ${priceRange}%, var(--surface-variant) ${priceRange}%, var(--surface-variant) 100%)`
                }}
              />
            </div>
          )}

          {showBrandFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                {t.brand}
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
                <option value="">{t.brandPlaceholder}</option>
                {brands.map((brand) => (
                  <option key={brand} value={brand}>{brand}</option>
                ))}
              </select>
            </div>
          )}

          {showCategoryFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                {t.category}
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
                <option value="">{t.categoryPlaceholder}</option>
                {categories.map((category) => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
            </div>
          )}

          {showTagFilter && (
            <div>
              <label className="block font-medium mb-3 text-sm" style={{ color: 'var(--on-surface)' }}>
                {t.tags}
              </label>
              <input 
                type="text" 
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border transition-colors focus:outline-none focus:ring-2" 
                placeholder={t.tagsPlaceholder}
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
            {t.apply}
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
            {t.reset}
          </button>
        </div>
      </div>
    </aside>
  );
}