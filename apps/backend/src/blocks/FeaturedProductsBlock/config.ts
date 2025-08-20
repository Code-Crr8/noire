import type { Block } from 'payload'

export const FeaturedProductsBlock: Block = {
  slug: 'featuredProducts',
  fields: [
    { name: 'headline', type: 'text' },
    {
      name: 'products',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
    },
    {
      name: 'displayStyle',
      type: 'select',
      options: ['carousel', 'grid', 'list'],
    },
    { name: 'showPagination', type: 'checkbox' },
    {
      name: 'itemsPerRow',
      type: 'select',
      options: ['2', '3', '4', 'auto'],
    },
  ],
}
