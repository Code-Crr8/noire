import { Block } from 'payload/types'

export const ProductGrid: Block = {
  slug: 'productGrid', // This is the blockType key
  labels: {
    singular: 'Product Grid (Dynamic)',
    plural: 'Product Grids',
  },
  fields: [
    {
      name: 'headline',
      type: 'text',
      label: 'Headline',
    },
    {
      name: 'category',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      hasMany: false, // We select ONE category to show (e.g., Catering)
      label: 'Select Category to Display',
    },
    {
      name: 'limit',
      type: 'number',
      label: 'Max Products (0 for all)',
      defaultValue: 12,
    }
  ],
}
