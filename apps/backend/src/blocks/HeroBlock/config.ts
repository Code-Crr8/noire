import type { Block } from 'payload'

export const HeroBlock: Block = {
  slug: 'hero',
  labels: {
    singular: 'Hero',
    plural: 'Heros',
  },
  fields: [
    { name: 'headline', type: 'text' },
    { name: 'subheadline', type: 'text' },
    {
      name: 'alignment',
      type: 'select',
      options: ['left', 'center', 'right'],
    },
    {
      name: 'backgroundImage',
      type: 'relationship',
      relationTo: 'media',
    },
    {
      name: 'overlay',
      type: 'group',
      fields: [
        { name: 'enabled', type: 'checkbox' },
        { name: 'color', type: 'text' },
        { name: 'opacity', type: 'number' },
      ],
    },
    {
      name: 'cta',
      type: 'group',
      fields: [
        { name: 'label', type: 'text' },
        { name: 'href', type: 'text' },
        {
          name: 'type',
          type: 'select',
          options: ['default', 'toggle'],
        },
        {
          name: 'style',
          type: 'select',
          options: ['Elevated button', 'Filled button', 'Filled tonal button', 'Outlined button', 'Text button'],
        },
        {
          name: 'size',
          type: 'select',
          options: ['Extra small', 'Small', 'Medium', 'Large', 'Extra large'],
        },
        {
          name: 'cornerStyle',
          type: 'select',
          options: ['round', 'square', 'custom'],
        },
      ],
    },
  ],
}
