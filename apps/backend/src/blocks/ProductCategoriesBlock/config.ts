import type { Block } from 'payload'

export const ProductCategoriesBlock: Block = {
  slug: 'productCategories',
  fields: [
    { name: 'headline', type: 'text' },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
    },
    {
      name: 'displayStyle',
      type: 'select',
      options: ['grid', 'carousel'],
    },
    {
      name: 'gridColumns',
      type: 'select',
      options: ['2', '3', '4', 'auto'],
    },
  ],
}
