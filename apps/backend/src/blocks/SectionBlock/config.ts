import type { Block } from 'payload'

// --- Step 1: Import all your standard blocks AND the new ColumnBlock ---
import { HeroBlock } from '../HeroBlock/config'
import { Content } from '../Content/config'
import { ImageBlock } from '../ImageBlock/config'
import { FeaturedProductsBlock } from '../FeaturedProductsBlock/config'
import { ProductCategoriesBlock } from '../ProductCategoriesBlock/config'
import { CTABlock } from '../CTABlock/config'
import { SpacerBlock } from '../SpacerBlock/config'
import { NavigationBlock } from '../NavigationBlock/config'
import { ColumnBlock } from '../ColumnBlock/config' // <-- IMPORT THE NEW COLUMN BLOCK

export const SectionBlock: Block = {
  slug: 'section',
  labels: {
    singular: 'Section',
    plural: 'Sections',
  },
  fields: [
    {
      name: 'gridConfig',
      label: 'Grid Layout',
      type: 'select',
      required: true,
      defaultValue: '1-col',
      options: [
        { label: '1 Column', value: '1-col' },
        { label: '2 Columns', value: '2-col' },
        { label: '3 Columns', value: '3-col' },
        { label: '4 Columns', value: '4-col' },
        { label: '6 Columns', value: '6-col' },
        { label: '2/3 + 1/3', value: '2-1' },
        { label: '1/3 + 2/3', value: '1-2' },
        { label: 'Custom', value: 'custom' },
      ],
    },
    {
      name: 'gap',
      label: 'Gutters (Spacing between items)',
      type: 'select',
      defaultValue: 'medium',
      options: [
        { label: 'None', value: 'none' },
        { label: 'Small', value: 'small' },
        { label: 'Medium', value: 'medium' },
        { label: 'Large', value: 'large' },
      ],
    },
    {
      name: 'padding',
      label: 'Vertical Padding (Spacing above/below)',
      type: 'group',
      fields: [
        { name: 'top', type: 'select', defaultValue: 'medium', options: ['none', 'small', 'medium', 'large'] },
        { name: 'bottom', type: 'select', defaultValue: 'medium', options: ['none', 'small', 'medium', 'large'] },
      ],
    },
    {
      name: 'backgroundColor',
      type: 'text',
      admin: { description: 'Hex color (optional)' },
    },
    {
      name: 'blocks',
      label: 'Section Content',
      type: 'blocks',
      // --- Step 2: Add the ColumnBlock to this list ---
      blocks: [
        HeroBlock,
        Content,
        ImageBlock,
        FeaturedProductsBlock,
        ProductCategoriesBlock,
        CTABlock,
        SpacerBlock,
        NavigationBlock,
        ColumnBlock, // <-- ALLOW A SECTION TO CONTAIN A COLUMN
      ],
    },
  ],
}

// --- Step 3: DELETE the old recursive code ---
// The entire block of code that was here has been removed.