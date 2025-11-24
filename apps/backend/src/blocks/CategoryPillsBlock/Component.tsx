'use client'

import type { Category } from '@/payload-types'
import { useFilters } from '@/providers/FilterProvider'
import { useRouter, useSearchParams } from 'next/navigation'
import React from 'react'

interface CategoryOption {
  label: string
  value: string
}

export function CategoryPillsBlock({
  headline,
  categories: categoriesFromProps,
}: {
  headline?: string
  categories?: Category[]
}) {
  const { filters, setFilters } = useFilters()
  const router = useRouter()
  const searchParams = useSearchParams()

  const categoryOptions: CategoryOption[] =
    categoriesFromProps?.map(c => ({
      label: c.title || '',
      value: String(c.slug || c.id),
    })) || []
  categoryOptions.sort((a, b) => a.label.localeCompare(b.label))

  // 2. Handle Click
  const handleCategoryClick = (slug: string) => {
    // A. Update the Filter Context (Updates ProductGrid immediately)
    // Toggle logic: if clicking the active one, clear it, otherwise set it.
    const newCategories = filters.categories.includes(slug) ? [] : slug ? [slug] : []

    setFilters({
      ...filters,
      categories: newCategories,
    })

    // B. Update the URL (Visual "Breadcrumb" effect)
    const params = new URLSearchParams(searchParams.toString())
    if (newCategories.length > 0) {
      params.set('category', newCategories[0])
    } else {
      params.delete('category')
    }

    // Push to URL without reloading page
    router.push(`?${params.toString()}`, { scroll: false })
  }

  return (
    <div className="w-full py-6">
      {headline && (
        <h3 className="text-xl font-bold mb-4 px-1" style={{ color: 'var(--on-background)' }}>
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
          className="whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-semibold transition-all"
          style={{
            backgroundColor: filters.categories.length === 0 ? 'var(--primary)' : 'var(--surface)',
            color: filters.categories.length === 0 ? 'var(--on-primary)' : 'var(--on-surface)',
            border: '1px solid',
            borderColor: filters.categories.length === 0 ? 'var(--primary)' : 'var(--outline)',
          }}
        >
          Alles
        </button>

        {/* Category Pills */}
        {categoryOptions.map(cat => {
          const isActive = filters.categories.includes(cat.value)

          return (
            <button
              key={cat.value}
              onClick={() => handleCategoryClick(cat.value)}
              className="whitespace-nowrap px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-200 hover:opacity-90"
              style={{
                backgroundColor: isActive ? 'var(--primary)' : 'var(--surface)',
                color: isActive ? 'var(--on-primary)' : 'var(--on-surface)',
                border: '1px solid',
                borderColor: isActive ? 'var(--primary)' : 'var(--outline)',
                boxShadow: isActive ? '0 4px 6px -1px rgba(0, 0, 0, 0.1)' : 'none',
              }}
            >
              {cat.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}