import type { Block } from 'payload'

export const HeroBlock: Block = {
  slug: 'hero',
  labels: {
    singular: 'Hero Block',
    plural: 'Hero Blocks',
  },
  fields: [
    {
      name: 'headline',
      type: 'text',
      required: true,
    },
    {
      name: 'subheadline',
      type: 'text',
    },
    {
      name: 'alignment',
      type: 'select',
      defaultValue: 'center',
      options: [
        { label: 'Left', value: 'left' },
        { label: 'Center', value: 'center' },
        { label: 'Right', value: 'right' },
      ],
    },
    {
      name: 'cta', // This field holds the call-to-action button configuration
      label: 'Call to Action',
      type: 'group', // Using 'group' as your component seems to expect a single object
      fields: [
        {
          name: 'label',
          type: 'text',
          required: true,
        },
        {
          name: 'url',
          label: 'URL',
          type: 'text',
          required: true,
        },
        //
        // THIS IS THE CRITICAL FIX:
        // The 'style' field is changed from 'text' to 'select'.
        // The `value` for each option matches the exact strings your frontend component expects.
        // This will fix the TypeScript error during the build.
        //
        {
          name: 'style',
          type: 'select',
          required: true,
          options: [
            { label: 'Link', value: 'link' },
            { label: 'Text', value: 'text' },
            { label: 'Tertiary', value: 'tertiary' },
            { label: 'Destructive', value: 'destructive' },
            { label: 'Filled', value: 'filled' },
            { label: 'Elevated', value: 'elevated' },
            { label: 'Filled Tonal', value: 'filled-tonal' },
            { label: 'Outlined', value: 'outlined' },
          ],
        },
        {
          name: 'cornerStyle',
          type: 'select',
          defaultValue: 'round',
          options: [
            { label: 'Round', value: 'round' },
            { label: 'Square', value: 'square' },
            { label: 'Custom', value: 'custom' },
          ],
        },
      ],
    },
  ],
}