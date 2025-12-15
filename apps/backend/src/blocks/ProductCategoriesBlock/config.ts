import type { Block } from 'payload'

export const ProductCategoriesBlock: Block = {
  slug: 'productCategories',
  fields: [
    { name: 'headline', type: 'text' },
     {
      name: 'targetPage',
      label: 'Link to specific Page',
      type: 'relationship',
      relationTo: 'pages',
      hasMany: false,
      admin: {
        position: 'sidebar',
        description: 'Select the page where these categories live (e.g. Catering). If empty, links default to current page.',
      },
    },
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
