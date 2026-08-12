import type { Block, Field } from 'payload'

import { CallToAction } from '../CallToAction/config'
import { Content } from '../Content/config'
import { CTABlock } from '../CTABlock/config'
import { FeaturedProductsBlock } from '../FeaturedProductsBlock/config'
import { FormBlock } from '../Form/config'
import { HeroBlock } from '../HeroBlock/config'
import { ImageBlock } from '../ImageBlock/config'
import { MediaBlock } from '../MediaBlock/config'
import { NavigationBlock } from '../NavigationBlock/config'
import { ProductCategoriesBlock } from '../ProductCategoriesBlock/config'
import { SpacerBlock } from '../SpacerBlock/config'
import { ProductGrid } from '../ProductGridBlock/index'
import { BreadCrumbBlock } from '../BreadCrumbBlock/config'
import { ProductFilterBlock } from '../ProductFilterBlock/index'
import { CategoryPillsBlock } from '../CategoryPillsBlock/config'
import { FooterBlock } from '../FooterBlock/config'

const paddingOptions: Field = {
  type: 'group',
  name: 'padding',
  label: 'Padding',
  fields: [
    {
      name: 'top',
      label: 'Top Padding',
      type: 'select',
      options: ['none', 'small', 'medium', 'large'],
      defaultValue: 'medium',
      admin: {
        width: '50%',
      },
    },
    {
      name: 'bottom',
      label: 'Bottom Padding',
      type: 'select',
      options: ['none', 'small', 'medium', 'large'],
      defaultValue: 'medium',
      admin: {
        width: '50%',
      },
    },
  ],
}

export const SectionBlock: Block = {
  slug: 'section',
  labels: {
    singular: 'Section',
    plural: 'Sections',
  },
  fields: [
    {
      name: 'backgroundColor',
      label: 'Background Color',
      type: 'text',
      admin: {
        description: 'Enter a hex color code (e.g., #F5F5F5)',
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'gridConfig',
          label: 'Grid Columns',
          type: 'select',
          options: ['1-col', '2-col', '3-col', '4-col'],
          defaultValue: '1-col',
          admin: {
            width: '50%',
          },
        },
        {
          name: 'gap',
          label: 'Gap Between Columns',
          type: 'text',
          admin: {
            description: 'e.g., 1rem, 16px',
            width: '50%',
          },
        },
      ],
    },
    paddingOptions,
    {
      name: 'blocks',
      label: 'Content Blocks',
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
        CallToAction,
        MediaBlock,
        FormBlock,
        ProductGrid,
        BreadCrumbBlock,
        ProductFilterBlock,
        CategoryPillsBlock,
        FooterBlock,
      ],
    },
  ],
}