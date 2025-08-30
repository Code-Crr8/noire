import React from 'react';

// Define the props to match your JSON's "props" object for a "Section"
interface SectionProps {
  padding?: {
    top?: 'small' | 'medium' | 'large' | 'none';
    bottom?: 'small' | 'medium' | 'large' | 'none';
  };
  backgroundColor?: string;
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

export function Section({ padding, backgroundColor, children }: SectionProps) {
  const pt = paddingTopClasses[padding?.top || 'none'];
  const pb = paddingBottomClasses[padding?.bottom || 'none'];

  return (
    <section className={`${pt} ${pb}`} style={{ backgroundColor }}>
      <div className="container mx-auto px-4">
        {children}
      </div>
    </section>
  );
}
