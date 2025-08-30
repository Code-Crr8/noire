import * as React from 'react';
import { Hero } from '@/components/blocks/Hero';
import { ProductCarousel } from '@/components/blocks/ProductCarousel';
import { CategoryGrid } from '@/components/blocks/CategoryGrid';

// The "dictionary" mapping string names to component functions
const components: Record<string, React.ComponentType<any> | ((props: any) => Promise<JSX.Element>)> = {
  Hero,
  ProductCarousel,
  CategoryGrid,
};

interface Block {
  component: string;
  props: any;
}

// The Renderer component
export function BlockRenderer({ block }: { block: Block }) {
  // Check if the component name from the JSON exists in our dictionary
  if (typeof components[block.component] !== 'undefined') {
    const Component = components[block.component];
    // If it exists, render it and spread the `props` object from the JSON
   
    return <Component {...block.props} />;
  }

  // Return a helpful placeholder if the component isn't mapped yet
  return (
    <div className="bg-red-200 p-4 border border-red-500">
      <p>The component <strong>{block.component}</strong> has not been created yet.</p>
    </div>
  );
}