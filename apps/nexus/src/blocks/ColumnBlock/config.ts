import type { Block } from 'payload'

// --- Step 1: Import all the CONTENT blocks that you want to be able to place INSIDE a column ---
// Make sure the paths are correct for your project structure.
import { HeroBlock } from '../HeroBlock/config'
import { Content } from '../Content/config'
import { ImageBlock } from '../ImageBlock/config'
import { FeaturedProductsBlock } from '../FeaturedProductsBlock/config'
import { ProductCategoriesBlock } from '../ProductCategoriesBlock/config'
import { CTABlock } from '../CTABlock/config'
import { SpacerBlock } from '../SpacerBlock/config'
import { NavigationBlock } from '../NavigationBlock/config'

export const ColumnBlock: Block = {
  slug: 'column',
  labels: {
    singular: 'Column Container',
    plural: 'Column Containers',
  },
  fields: [
    {
      name: 'blocks',
      label: 'Column Content',
      type: 'blocks',
      required: true,
      // --- Step 2: List all the content blocks here ---
      // IMPORTANT: Do NOT include SectionBlock or ColumnBlock in this list
      // to prevent infinite nesting.
      blocks: [
        HeroBlock,
        Content,
        ImageBlock,
        FeaturedProductsBlock,
        ProductCategoriesBlock,
        CTABlock,
        SpacerBlock,
        NavigationBlock,
      ],
    },
  ],
}