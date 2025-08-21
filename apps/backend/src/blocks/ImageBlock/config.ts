import type { Block } from 'payload'

export const ImageBlock: Block = {
  slug: 'image',
  fields: [
    {
      name: 'image',
      type: 'relationship',
      relationTo: 'media',
    },
    { name: 'alt', type: 'text' },
    { name: 'caption', type: 'text' },
    {
      name: 'aspectRatio',
      type: 'select',
      options: ['auto', '1:1', '4:3', '16:9', '3:2'],
    },
  ],
}
