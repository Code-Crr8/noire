import type { Block } from 'payload'

export const SpacerBlock: Block = {
  slug: 'spacer',
  fields: [
    {
      name: 'height',
      type: 'select',
      options: ['small', 'medium', 'large', 'xlarge'],
    },
  ],
}
