import type { Block } from 'payload'

import { HeroBlock } from '../HeroBlock/config'
import { Content } from '../Content/config'
import { ImageBlock } from '../ImageBlock/config'
import { FeaturedProductsBlock } from '../FeaturedProductsBlock/config'
import { ProductCategoriesBlock } from '../ProductCategoriesBlock/config'
import { CTABlock } from '../CTABlock/config'
import { SpacerBlock } from '../SpacerBlock/config'
import { NavigationBlock } from '../NavigationBlock/config'

export const SectionBlock: Block = {
  slug: 'section',
  labels: {
    singular: 'Section',
    plural: 'Sections',
  },
  fields: [
    {
      name: 'gridConfig',
      type: 'select',
      required: true,
      options: [
        { label: '1 Column', value: '1-col' },
        { label: '2 Columns', value: '2-col' },
        { label: '3 Columns', value: '3-col' },
        { label: '4 Columns', value: '4-col' },
        { label: '2 / 1', value: '2-1' },
        { label: '1 / 2', value: '1-2' },
        { label: '1 / 1 / 1', value: '1-1-1' },
        { label: 'Custom', value: 'custom' },
      ],
    },
    {
      name: 'gap',
      type: 'select',
      options: ['none', 'small', 'medium', 'large'],
    },
    {
      name: 'padding',
      type: 'group',
      fields: [
        { name: 'top', type: 'select', options: ['none', 'small', 'medium', 'large'] },
        { name: 'bottom', type: 'select', options: ['none', 'small', 'medium', 'large'] },
      ],
    },
    {
      name: 'backgroundColor',
      type: 'text',
      admin: { description: 'Hex color (optional)' },
    },
    {
      name: 'blocks',
      type: 'blocks',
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
