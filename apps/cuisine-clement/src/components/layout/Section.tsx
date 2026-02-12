import React from 'react';

// Define the props to match your JSON's "props" object for a "Section"
interface SectionProps {
  padding?: {
    top?: 'small' | 'medium' | 'large' | 'none';
    bottom?: 'small' | 'medium' | 'large' | 'none';
  };
  backgroundColor?: string | null;
  gridColumns?: number;
  children: React.ReactNode;
}

// Map prop values to Tailwind classes
const paddingTopClasses = {
  small: 'pt-8',
  medium: 'pt-16',
  large: 'pt-24',
  none: 'pt-0',
};
const paddingBottomClasses = {
  small: 'pb-8',
  medium: 'pb-16',
  large: 'pb-24',
  none: 'pb-0',
};

export function Section({ padding, backgroundColor, gridColumns = 1, children }: SectionProps) {
  const pt = paddingTopClasses[padding?.top || 'none'];
  const pb = paddingBottomClasses[padding?.bottom || 'none'];

  // Determine grid layout based on gridColumns
  let gridClass = '';
  if (gridColumns === 2) {
    // Two-column layout: sidebar (filter) on left, main content on right
    gridClass = 'grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6 items-start';
  } else if (gridColumns > 2) {
    // For 3+ columns, use equal width columns
    gridClass = `grid grid-cols-1 md:grid-cols-2 lg:grid-cols-${gridColumns} gap-6`;
  }
  // If gridColumns === 1, no grid class (default flex/block behavior)

  return (
    <section 
      className={`${pt} ${pb} relative z-0`}
      style={{ backgroundColor: backgroundColor || undefined }}
    >
      <div className={`container mx-auto px-4 ${gridClass}`}>
        {children}
      </div>
    </section>
  );
}