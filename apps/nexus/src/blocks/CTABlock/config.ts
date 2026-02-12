import type { Block } from 'payload'

export const CTABlock: Block = {
  slug: 'cta',
  fields: [
    { name: 'headline', type: 'text' },
    { name: 'subheadline', type: 'text' },
    {
      name: 'backgroundImage',
      type: 'relationship',
      relationTo: 'media',
    },
    { name: 'backgroundColor', type: 'text' },
    { name: 'textColor', type: 'text' },
    {
      name: 'alignment',
      type: 'select',
      options: ['left', 'center', 'right'],
    },
    
  
    {
      name: 'button',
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