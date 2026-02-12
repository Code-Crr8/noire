import type { Block } from 'payload'

export const CategoryPillsBlock: Block = {
  slug: 'categoryPills',
  labels: {
    singular: 'Category Pills',
    plural: 'Category Pills',
  },
  fields: [
    {
      name: 'headline',
      type: 'text',
      label: 'Headline',
    },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
      label: 'Categories to show',
    },
  ],
}
