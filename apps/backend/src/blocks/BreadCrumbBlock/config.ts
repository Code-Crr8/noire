import type { Block } from 'payload'

export const BreadCrumbBlock: Block = {
  slug: 'breadcrumb',
  labels: {
    singular: 'Breadcrumb',
    plural: 'Breadcrumbs',
  },
  fields: [
    {
      name: 'color',
      type: 'select',
      options: [
        { label: 'Dark', value: 'text-gray-900' },
        { label: 'Light', value: 'text-white' },
        { label: 'Primary', value: 'text-primary' },
      ],
      defaultValue: 'text-gray-900',
    }
  ],
}