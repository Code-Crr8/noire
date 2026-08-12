import type * as React from "react";
import { Hero } from '@/components/blocks/Hero';
import { ProductCarousel } from '@/components/blocks/ProductCarousel';
import { CategoryGrid } from '@/components/blocks/CategoryGrid';
import { ProductGrid } from '@/components/blocks/ProductGrid';
import { BreadcrumbBlock } from '@/components/blocks/BreadcrumbBlock';
import { ProductFilterBlock } from '@/components/blocks/ProductFilterBlock';
import { CategoryPillsBlock } from '@/components/blocks/CategoryPillsBlock';
import { FooterBlock } from '@/components/blocks/FooterBlock';

// The "dictionary" mapping string names to component functions
const components: Record<
  string,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  React.ComponentType<any> | ((props: any) => Promise<React.ReactElement>)
> = {
  Hero,
  ProductCarousel,
  CategoryGrid,
  ProductGrid,
  BreadcrumbBlock, 
  ProductFilterBlock,
  CategoryPillsBlock,
  FooterBlock,
};

interface Block {
  component: string;
  props: Record<string, unknown>;
}

// The Renderer component
export function BlockRenderer({ block }: { block: Block }) {
  if (typeof components[block.component] !== 'undefined') {
    const Component = components[block.component];
    
    const props = block.props;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return <Component {...props} />;
  }

  // Return a helpful placeholder if the component isn't mapped yet
  return (
    <div className="bg-red-200 p-4 border border-red-500">
      <p>The component <strong>{block.component}</strong> has not been created yet.</p>
    </div>
  );
}