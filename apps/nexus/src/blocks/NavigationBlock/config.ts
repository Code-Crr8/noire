import type { Block } from 'payload'

export const NavigationBlock: Block = {
  slug: 'navigation',
  fields: [
    {
      name: 'links',
      type: 'array',
      fields: [
        { name: 'label', type: 'text' },
        { name: 'href', type: 'text' },
        { name: 'isExternal', type: 'checkbox' },
      ],
    },
    {
      name: 'style',
      type: 'select',
      options: ['horizontal', 'vertical', 'pills', 'underline'],
    },
  ],
}